import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";

import { StoreKey } from "@/constants/Constant";
import { API_ENDPOINTS } from "@/config/apiConfig";
import { clearStoredBodyVitalsContext } from "@/features/self-care/services/body-vitals/storage";
import { setStoredUser } from "@/services/storageService";

export const AUTH_SESSION_DEFAULT_TIMEOUT_MS = 15 * 24 * 60 * 60 * 1000;
export const AUTH_SESSION_TEST_TIMEOUT_MS = 15 * 60 * 1000;
// Startup must never be blocked by a refresh request. If the API is slow or
// temporarily unavailable, the app can still open and let the user sign in.
export const AUTH_REFRESH_REQUEST_TIMEOUT_MS = 10_000;

const TEST_MODE_KEY = StoreKey.AUTH_SESSION_TEST_MODE_KEY;
const DEVICE_INSTALL_MARKER = StoreKey.DEVICE_INSTALL_MARKER_KEY;

let installationDeviceIdPromise: Promise<string> | null = null;

/** Return one app-generated ID per install, rotating it after app data is reset. */
export async function getInstallationDeviceId(): Promise<string> {
  if (!installationDeviceIdPromise) {
    installationDeviceIdPromise = (async () => {
      const installMarker = await AsyncStorage.getItem(DEVICE_INSTALL_MARKER);
      let deviceId = await SecureStore.getItemAsync(StoreKey.DEVICE_ID_KEY);

      // AsyncStorage is removed on uninstall. On iOS, SecureStore's Keychain
      // value can remain, so a missing marker means the secure ID belongs to a
      // previous installation and must be replaced.
      if (!installMarker || !deviceId) {
        deviceId = Crypto.randomUUID();
        await SecureStore.setItemAsync(StoreKey.DEVICE_ID_KEY, deviceId);
      }

      if (!installMarker) {
        await AsyncStorage.setItem(DEVICE_INSTALL_MARKER, "installed");
      }

      return deviceId;
    })().catch((error) => {
      installationDeviceIdPromise = null;
      throw error;
    });
  }

  return installationDeviceIdPromise;
}

async function clearAuthStorage(clearOnboarding = false) {
  delete axios.defaults.headers.common["Authorization"];
  const storageTasks = [
    SecureStore.deleteItemAsync(StoreKey.TOKEN_KEY),
    SecureStore.deleteItemAsync(StoreKey.REFRESH_TOKEN),
    SecureStore.deleteItemAsync(StoreKey.LAST_ACTIVE_KEY),
    clearStoredBodyVitalsContext(),
    setStoredUser(null),
  ];

  if (clearOnboarding) {
    storageTasks.push(
      SecureStore.deleteItemAsync(StoreKey.ONBOARDING_DONE_KEY)
    );
  }

  await Promise.allSettled(storageTasks);
}

export async function clearAuthSession() {
  await clearAuthStorage();
}

export async function clearAuthAndOnboarding() {
  await clearAuthStorage(true);
}

export async function getAuthSessionTestModeEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(TEST_MODE_KEY)) === "true";
}

export async function setAuthSessionTestModeEnabled(
  enabled: boolean
): Promise<void> {
  if (enabled) {
    await AsyncStorage.setItem(TEST_MODE_KEY, "true");
    return;
  }

  await AsyncStorage.removeItem(TEST_MODE_KEY);
}

export async function getAuthSessionTimeoutMs(): Promise<number> {
  const testModeEnabled = await getAuthSessionTestModeEnabled();
  return testModeEnabled
    ? AUTH_SESSION_TEST_TIMEOUT_MS
    : AUTH_SESSION_DEFAULT_TIMEOUT_MS;
}

export async function touchAuthSessionActivity(): Promise<void> {
  await SecureStore.setItemAsync(
    StoreKey.LAST_ACTIVE_KEY,
    String(Date.now())
  );
}

export async function getFreshAuthTokenOrClearSession(): Promise<string | null> {
  const token = await SecureStore.getItemAsync(StoreKey.TOKEN_KEY);
  if (!token) return null;

  const lastActiveRaw = await SecureStore.getItemAsync(StoreKey.LAST_ACTIVE_KEY);
  const lastActive = Number(lastActiveRaw);

  if (!lastActiveRaw || !Number.isFinite(lastActive)) {
    await touchAuthSessionActivity();
    return token;
  }

  const timeoutMs = await getAuthSessionTimeoutMs();
  const isExpired = Date.now() - lastActive >= timeoutMs;

  if (isExpired) {
    await clearAuthStorage();
    return null;
  }

  return token;
}

/** Exchange the persisted refresh token for a fresh access token at startup. */
export async function refreshAccessTokenOrClearSession(): Promise<string | null> {
  const startedAt = Date.now();
  console.log("[auth] reading stored refresh token");
  const refresh = await SecureStore.getItemAsync(StoreKey.REFRESH_TOKEN);
  if (!refresh) {
    console.log("[auth] no refresh token found; continuing as signed out");
    await clearAuthStorage();
    return null;
  }

  try {
    console.log("[auth] startup refresh request started");
    // Use a bare Axios request so startup does not depend on authenticated
    // interceptors or a possibly expired access-token header.
    const response = await axios.post<{
      success: boolean;
      data?: { access?: string; refresh?: string };
    }>(API_ENDPOINTS.refreshToken, {
      refresh,
    }, {
      timeout: AUTH_REFRESH_REQUEST_TIMEOUT_MS,
    });
    const access = response.data?.success ? response.data.data?.access : null;
    if (!access) throw new Error("Refresh response did not include an access token");

    await SecureStore.setItemAsync(StoreKey.TOKEN_KEY, access);
    const rotatedRefresh = response.data.data?.refresh;
    if (rotatedRefresh) {
      await SecureStore.setItemAsync(StoreKey.REFRESH_TOKEN, rotatedRefresh);
    }
    await touchAuthSessionActivity();
    console.log("[auth] startup refresh request succeeded", {
      durationMs: Date.now() - startedAt,
    });
    return access;
  } catch (error) {
    console.warn("[auth] startup refresh request failed", {
      message: error instanceof Error ? error.message : String(error),
      durationMs: Date.now() - startedAt,
    });
    await clearAuthStorage();
    return null;
  }
}
