import React, { useContext, useEffect, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { PanResponder, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";

import ThemeContext from "@/contexts/ThemeContext";
import { ROUTES } from "@/constants/routes";
import { SVATypography } from "@/theme/typography";
import { getDailyWisdomCard, getSavedWisdomIds, getWisdomCards, saveWisdomCard } from "@/features/tools/services/wisdomService";
import type { WisdomCard } from "@/features/tools/data/wisdomCards";

export function WisdomCardTile({
  card,
  onPress,
  saved,
  onToggleSaved,
  style,
}: {
  card: WisdomCard;
  onPress: () => void;
  saved?: boolean;
  onToggleSaved?: () => void;
  style?: ViewStyle;
}) {
  const { svaColors, spacing } = useContext(ThemeContext);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Read ${card.title}, ${card.readTime} seconds`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, { borderColor: `${card.accent}48`, padding: spacing.md, borderRadius: 20 }, style, pressed && styles.pressed]}
    >
      <LinearGradient
        colors={[`${card.accent}26`, `${card.accent}0D`, svaColors.surface.base]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.tileHeader}>
        <View style={[styles.tileIcon, { backgroundColor: `${card.accent}24` }]}>
          <Ionicons name={card.icon as keyof typeof Ionicons.glyphMap} size={19} color={card.accent} />
        </View>
        <Text style={[styles.category, { color: card.accent }]} numberOfLines={1}>{card.category}</Text>
        {onToggleSaved ? (
          <Pressable accessibilityRole="button" accessibilityLabel={saved ? "Remove saved card" : "Save card"} hitSlop={8} onPress={onToggleSaved}>
            <Ionicons name={saved ? "heart" : "heart-outline"} size={19} color={saved ? svaColors.brand.primary : svaColors.text.secondary} />
          </Pressable>
        ) : null}
      </View>
      <Text style={[styles.tileTitle, { color: svaColors.text.primary }]} numberOfLines={2}>{card.title}</Text>
      <Text style={[styles.preview, { color: svaColors.text.secondary }]} numberOfLines={2}>{card.preview}</Text>
      <View style={styles.tileFooter}>
        <Text style={[styles.readTime, { color: svaColors.text.secondary }]}>{card.readTime} sec</Text>
        <Ionicons name="arrow-forward" size={16} color={card.accent} />
      </View>
    </Pressable>
  );
}

export function WisdomTodayCard() {
  const { svaColors, spacing } = useContext(ThemeContext);
  const [index, setIndex] = useState(0);
  const [cards, setCards] = useState<WisdomCard[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const swipeResponder = React.useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dx) > 22 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onPanResponderRelease: (_event, gesture) => {
      if (Math.abs(gesture.dx) < 45 || cards.length < 2) return;
      setIndex((current) => (current + (gesture.dx < 0 ? 1 : cards.length - 1)) % cards.length);
    },
  }), [cards.length]);
  const card = cards.length ? cards[index % cards.length] : undefined;
  const stylesForTheme = useMemo(() => ({
    card: { backgroundColor: svaColors.surface.raised, borderColor: svaColors.border.default, padding: spacing.md },
  }), [svaColors, spacing]);

  useEffect(() => {
    let active = true;
    void Promise.all([getDailyWisdomCard(), getWisdomCards(), getSavedWisdomIds()]).then(([daily, list, ids]) => {
      if (!active) return;
      setCards([daily, ...list.filter((item) => item.id !== daily.id)]);
      setSavedIds([...ids, ...[daily, ...list].filter((item) => item.isSaved).map((item) => item.id)]);
    }).catch((error) => console.warn("Unable to load Wisdom preview", error));
    return () => { active = false; };
  }, []);
  const toggle = async () => {
    if (!card) return;
    const isSaved = savedIds.includes(card.id);
    await saveWisdomCard(card.id, !isSaved);
    setSavedIds(await getSavedWisdomIds());
  };

  return (
    <View {...swipeResponder.panHandlers} style={[styles.todayCard, stylesForTheme.card]}>
      {card ? <>
      <View style={styles.todayTop}>
        <View style={styles.todayLabelRow}>
          <View style={[styles.spark, { backgroundColor: card.accent }]}><Ionicons name="sparkles" size={12} color="#1C1E1A" /></View>
          <Text style={[styles.todayLabel, { color: svaColors.text.secondary }]}>WISDOM FOR TODAY</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={savedIds.includes(card.id) ? "Remove saved card" : "Save card"} onPress={toggle} hitSlop={8}>
          <Ionicons name={savedIds.includes(card.id) ? "heart" : "heart-outline"} size={20} color={savedIds.includes(card.id) ? svaColors.brand.primary : svaColors.text.secondary} />
        </Pressable>
      </View>
      <Text style={[styles.todayCategory, { color: card.accent }]}>{card.category}</Text>
      <Text style={[styles.todayTitle, { color: svaColors.text.primary }]}>{card.title}</Text>
      <Text style={[styles.todayPreview, { color: svaColors.text.secondary }]} numberOfLines={2}>{card.preview}</Text>
      <View style={styles.todayBottom}>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: ROUTES.AUTH.TOOLS_WISDOM_DETAIL as never, params: { wisdomId: card.id } })} style={styles.readTip}>
          <Text style={[styles.readTipText, { color: svaColors.brand.primary }]}>Read the tip</Text>
          <Ionicons name="arrow-forward" size={16} color={svaColors.brand.primary} />
        </Pressable>
        <View style={styles.carouselControls}>
          <Text style={[styles.counter, { color: svaColors.text.secondary }]}>{index + 1} / {cards.length}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Next wisdom card" hitSlop={8} onPress={() => setIndex((current) => (current + 1) % cards.length)}>
            <Ionicons name="chevron-forward-circle" size={24} color={svaColors.text.secondary} />
          </Pressable>
        </View>
      </View>
      </> : <View style={styles.todayLoading}><Text style={[styles.todayPreview, { color: svaColors.text.secondary }]}>A small idea for everyday life is on its way.</Text></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { minHeight: 0, borderWidth: 1, overflow: "hidden" },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
  tileHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  tileIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  category: { flex: 1, fontFamily: SVATypography.fontFamily.bodyMedium, fontSize: 10, letterSpacing: 0.3 },
  tileTitle: { fontFamily: SVATypography.fontFamily.displayStrong, fontSize: 22, lineHeight: 25, marginTop: 12, marginBottom: 3 },
  preview: { fontFamily: SVATypography.fontFamily.body, fontSize: 12, lineHeight: 17 },
  tileFooter: { marginTop: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  readTime: { fontFamily: SVATypography.fontFamily.mono, fontSize: 9, letterSpacing: 0.15 },
  todayCard: { borderWidth: 1, borderRadius: 23, overflow: "hidden" },
  todayTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 15 },
  todayLabelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  spark: { width: 22, height: 22, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  todayLabel: { fontFamily: SVATypography.fontFamily.mono, fontSize: 9, letterSpacing: 1.1 },
  todayCategory: { fontFamily: SVATypography.fontFamily.bodyMedium, fontSize: 11, marginBottom: 3 },
  todayTitle: { fontFamily: SVATypography.fontFamily.displayStrong, fontSize: 27, lineHeight: 31 },
  todayPreview: { fontFamily: SVATypography.fontFamily.body, fontSize: 13, lineHeight: 19, marginTop: 3 },
  todayBottom: { marginTop: 17, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  todayLoading: { minHeight: 125, justifyContent: "center" },
  readTip: { flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 4 },
  readTipText: { fontFamily: SVATypography.fontFamily.bodyStrong, fontSize: 12 },
  carouselControls: { flexDirection: "row", alignItems: "center", gap: 10 },
  counter: { fontFamily: SVATypography.fontFamily.mono, fontSize: 9 },
});
