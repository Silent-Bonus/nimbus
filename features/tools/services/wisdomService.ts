import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

import { API_ENDPOINTS } from "@/config/apiConfig";
import mockWisdomApi from "@/features/tools/data/mockWisdomApi.json";
import {
  mapWisdomApiCard,
  type WisdomApiCard,
  type WisdomCard,
  type WisdomCategory,
} from "@/features/tools/data/wisdomCards";

const SAVED_WISDOM_KEY = "@nimbus/saved-wisdom-cards";
type MockWisdomApi = {
  categories: { data: WisdomCategory[] };
  cards: { data: WisdomApiCard[] };
  dailyCard: WisdomApiCard;
  savedCards: { data: WisdomApiCard[] };
  saveCardResponse: { is_saved: boolean };
  unsaveCardResponse: { is_saved: boolean };
  viewResponse: { viewed: boolean };
};
const mock = mockWisdomApi as MockWisdomApi;

type WisdomListFilters = {
  category?: string;
  cardType?: string;
  tag?: string;
  search?: string;
};

const isNotFound = (error: any) => error?.response?.status === 404;
const unwrapList = (result: any): WisdomApiCard[] =>
  Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : [];
const unwrapCard = (result: any): WisdomApiCard => result?.data ?? result;

async function readLocalSavedIds(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(SAVED_WISDOM_KEY);
    const value: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

async function writeLocalSavedIds(ids: string[]): Promise<void> {
  await AsyncStorage.setItem(SAVED_WISDOM_KEY, JSON.stringify([...new Set(ids)]));
}

function categoryListFromMock(): WisdomCategory[] {
  return [...mock.categories.data].sort((a, b) => a.sort_order - b.sort_order);
}

function normalizedCard(card: WisdomApiCard, categories = categoryListFromMock()): WisdomCard {
  return mapWisdomApiCard(card, categories);
}

function localSavedMockCards(): WisdomApiCard[] {
  const savedIds = new Set(mock.savedCards.data.map((card) => card.slug));
  return mock.cards.data.filter((card) => savedIds.has(card.slug));
}

export async function getWisdomCategories(): Promise<WisdomCategory[]> {
  try {
    const response = await axios.get(API_ENDPOINTS.getWisdomCardCategories);
    const categories = unwrapList(response.data);
    return categories.length ? (categories as unknown as WisdomCategory[]).sort((a, b) => a.sort_order - b.sort_order) : categoryListFromMock();
  } catch (error) {
    if (isNotFound(error)) return categoryListFromMock();
    throw error;
  }
}

export async function getWisdomCategory(slug: string): Promise<WisdomCategory> {
  try {
    const response = await axios.get(API_ENDPOINTS.getWisdomCardCategory(slug));
    return response.data?.data ?? response.data;
  } catch (error) {
    if (isNotFound(error)) {
      const category = categoryListFromMock().find((item) => item.slug === slug);
      if (category) return category;
    }
    throw error;
  }
}

export async function getWisdomCards(filters: WisdomListFilters = {}): Promise<WisdomCard[]> {
  const categories = await getWisdomCategories();
  try {
    const response = await axios.get(API_ENDPOINTS.getWisdomCards, {
      params: {
        category: filters.category,
        card_type: filters.cardType,
        tag: filters.tag,
        search: filters.search,
      },
    });
    return unwrapList(response.data).map((card) => normalizedCard(card, categories));
  } catch (error) {
    if (!isNotFound(error)) throw error;
    const needle = filters.search?.trim().toLowerCase();
    return mock.cards.data
      .filter((card) => !filters.category || card.category === filters.category)
      .filter((card) => !filters.cardType || card.card_type === filters.cardType)
      .filter((card) => !filters.tag || card.tags?.includes(filters.tag))
      .filter((card) => !needle || `${card.title} ${card.front_text} ${card.category} ${card.tags?.join(" ")}`.toLowerCase().includes(needle))
      .map((card) => normalizedCard(card, categories));
  }
}

export async function getWisdomCard(slug: string): Promise<WisdomCard> {
  const categories = await getWisdomCategories();
  try {
    const response = await axios.get(API_ENDPOINTS.getWisdomCard(slug));
    return normalizedCard(unwrapCard(response.data), categories);
  } catch (error) {
    if (isNotFound(error)) {
      const card = mock.cards.data.find((item) => item.slug === slug);
      if (card) return normalizedCard(card, categories);
    }
    throw error;
  }
}

export async function getDailyWisdomCard(): Promise<WisdomCard> {
  const categories = await getWisdomCategories();
  try {
    const response = await axios.get(API_ENDPOINTS.getDailyWisdomCard);
    return normalizedCard(unwrapCard(response.data), categories);
  } catch (error) {
    if (isNotFound(error)) return normalizedCard(mock.dailyCard, categories);
    throw error;
  }
}

export async function getSavedWisdomCards(): Promise<WisdomCard[]> {
  const categories = await getWisdomCategories();
  try {
    const response = await axios.get(API_ENDPOINTS.getSavedWisdomCards);
    return unwrapList(response.data).map((card) => normalizedCard({ ...card, is_saved: true }, categories));
  } catch (error) {
    if (!isNotFound(error)) throw error;
    const locallySaved = await readLocalSavedIds();
    const hasLocalValue = (await AsyncStorage.getItem(SAVED_WISDOM_KEY)) !== null;
    const ids = new Set(hasLocalValue ? locallySaved : localSavedMockCards().map((card) => card.slug));
    return mock.cards.data.filter((card) => ids.has(card.slug)).map((card) => normalizedCard({ ...card, is_saved: true }, categories));
  }
}

export async function getSavedWisdomIds(): Promise<string[]> {
  const hasLocalValue = (await AsyncStorage.getItem(SAVED_WISDOM_KEY)) !== null;
  const ids = await readLocalSavedIds();
  if (hasLocalValue) return ids;
  return localSavedMockCards().map((card) => card.slug);
}

export async function saveWisdomCard(slug: string, shouldSave: boolean): Promise<boolean> {
  let result = shouldSave ? mock.saveCardResponse : mock.unsaveCardResponse;
  try {
    const response = shouldSave
      ? await axios.post(API_ENDPOINTS.saveWisdomCard(slug))
      : await axios.delete(API_ENDPOINTS.saveWisdomCard(slug));
    result = response.data;
  } catch (error) {
    if (!isNotFound(error)) throw error;
  }

  const current = await readLocalSavedIds();
  const next = shouldSave ? [...current, slug] : current.filter((id) => id !== slug);
  await writeLocalSavedIds(next);
  return result.is_saved;
}

export async function recordWisdomView(slug: string): Promise<{ viewed: boolean }> {
  try {
    const response = await axios.post(API_ENDPOINTS.recordWisdomCardView(slug));
    return response.data;
  } catch (error) {
    if (isNotFound(error)) return mock.viewResponse;
    throw error;
  }
}
