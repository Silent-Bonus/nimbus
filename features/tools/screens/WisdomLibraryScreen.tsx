import React, { useCallback, useContext, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import ThemeContext from "@/contexts/ThemeContext";
import ScreenHeader from "@/components/layout/ScreenHeader";
import { ScreenView } from "@/components/ui/theme-components/ScreenView";
import { ROUTES } from "@/constants/routes";
import { SVATypography } from "@/theme/typography";
import type { WisdomCard, WisdomCategory } from "@/features/tools/data/wisdomCards";
import { WisdomCardTile } from "@/features/tools/components/WisdomCards";
import { getSavedWisdomCards, getSavedWisdomIds, getWisdomCards, getWisdomCategories, saveWisdomCard } from "@/features/tools/services/wisdomService";

export default function WisdomLibraryScreen({ savedOnly = false }: { savedOnly?: boolean }) {
  const { svaColors, spacing } = useContext(ThemeContext);
  const { width } = useWindowDimensions();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [categories, setCategories] = useState<WisdomCategory[]>([]);
  const [cards, setCards] = useState<WisdomCard[]>([]);
  const [loading, setLoading] = useState(true);
  const styles = useMemo(() => makeStyles(svaColors, spacing), [svaColors, spacing]);
  const columns = width >= 620 ? 2 : 1;

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    const load = async () => {
      try {
        const [nextCategories, loadedCards, ids] = await Promise.all([
          getWisdomCategories(),
          savedOnly ? getSavedWisdomCards() : getWisdomCards({ category: selectedCategory === "all" ? undefined : selectedCategory }),
          getSavedWisdomIds(),
        ]);
        if (!active) return;
        const nextCards = loadedCards;
        setCategories(nextCategories);
        setCards(nextCards);
        setSavedIds([...ids, ...nextCards.filter((card) => card.isSaved).map((card) => card.id)]);
      } catch (error) {
        console.warn("Unable to load Wisdom cards", error);
        if (active) setCards([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [savedOnly, selectedCategory]));

  const toggle = async (id: string) => {
    const shouldSave = !savedIds.includes(id);
    await saveWisdomCard(id, shouldSave);
    setSavedIds((current) => shouldSave ? [...current, id] : current.filter((savedId) => savedId !== id));
    if (savedOnly && !shouldSave) setCards((current) => current.filter((card) => card.id !== id));
  };
  const featureCard = cards.find((card) => card.id === "eating-out-tonight") ?? cards[0];

  return (
    <ScreenView bgColor={svaColors.bg.base} padding={0} style={styles.screen}>
      <View style={styles.content}>
        <ScreenHeader
          title={savedOnly ? "Saved wisdom" : "Wisdom"}
          subtitle={savedOnly ? "A few ideas to return to." : "Small, useful ideas for everyday life."}
          onBack={() => router.back()}
          rightActions={savedOnly ? [{ icon: "library-outline", accessibilityLabel: "Browse Wisdom", onPress: () => router.replace(ROUTES.AUTH.TOOLS_WISDOM as never) }] : [{ icon: "heart", accessibilityLabel: "Saved wisdom", onPress: () => router.push(ROUTES.AUTH.TOOLS_WISDOM_SAVED as never) }]}
        />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {!savedOnly ? (
            <Pressable onPress={() => featureCard && router.push({ pathname: ROUTES.AUTH.TOOLS_WISDOM_DETAIL as never, params: { wisdomId: featureCard.id } })} style={styles.feature}>
              <View style={[styles.featureOrb, { backgroundColor: `${featureCard?.accent ?? svaColors.brand.primary}24` }]}>
                <Ionicons name={(featureCard?.icon ?? "restaurant-outline") as keyof typeof Ionicons.glyphMap} size={31} color={featureCard?.accent ?? svaColors.brand.primary} />
              </View>
              <View style={styles.featureCopy}>
                <Text style={[styles.featureEyebrow, { color: featureCard?.accent ?? svaColors.brand.primary }]}>A GENTLE PLACE TO START</Text>
                <Text style={[styles.featureTitle, { color: svaColors.text.primary }]}>{featureCard?.title ?? "Good food, without the guesswork"}</Text>
                <Text style={[styles.featureText, { color: svaColors.text.secondary }]}>{featureCard?.preview ?? "Simple ideas for choices that feel good in real life."}</Text>
                <View style={styles.featureAction}><Text style={[styles.featureActionText, { color: svaColors.brand.primary }]}>Explore a tip</Text><Ionicons name="arrow-forward" size={15} color={svaColors.brand.primary} /></View>
              </View>
            </Pressable>
          ) : null}

          {!savedOnly ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {[{ title: "All", slug: "all" }, ...categories].map((category) => {
                const active = selectedCategory === category.slug;
                const accent = category.slug === "all" ? svaColors.brand.primary : cards.find((card) => card.categorySlug === category.slug)?.accent ?? svaColors.brand.primary;
                return <Pressable key={category.slug} onPress={() => setSelectedCategory(category.slug)} style={[styles.chip, { borderColor: active ? accent : svaColors.border.default, backgroundColor: active ? `${accent}1D` : svaColors.surface.base }]}><Text style={[styles.chipText, { color: active ? accent : svaColors.text.secondary }]}>{category.title}</Text></Pressable>;
              })}
            </ScrollView>
          ) : null}

          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>{savedOnly ? "Your collection" : selectedCategory === "all" ? "Popular cards" : categories.find((category) => category.slug === selectedCategory)?.title ?? "Wisdom cards"}</Text>
            <Text style={styles.count}>{cards.length} {cards.length === 1 ? "card" : "cards"}</Text>
          </View>
          {loading ? <View style={styles.empty}><Text style={styles.emptyText}>Finding a few useful ideas…</Text></View> : cards.length ? (
            <View style={[styles.grid, columns === 2 && styles.twoColumns]}>
              {cards.map((card) => <WisdomCardTile key={card.id} card={card} style={columns === 2 ? styles.gridTile : undefined} saved={savedIds.includes(card.id)} onToggleSaved={() => void toggle(card.id)} onPress={() => router.push({ pathname: ROUTES.AUTH.TOOLS_WISDOM_DETAIL as never, params: { wisdomId: card.id } })} />)}
            </View>
          ) : (
            <View style={styles.empty}>
              <View style={[styles.emptyIcon, { backgroundColor: svaColors.brand.subtle }]}><Ionicons name={savedOnly ? "heart-outline" : "search-outline"} size={22} color={svaColors.brand.primary} /></View>
              <Text style={styles.emptyTitle}>{savedOnly ? "No saved cards yet" : "No cards found"}</Text>
              <Text style={styles.emptyText}>{savedOnly ? "Save a tip and it will be waiting here." : "Try another phrase or browse a different topic."}</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </ScreenView>
  );
}

const makeStyles = (colors: any, spacing: any) => StyleSheet.create({
  screen: { flex: 1 }, content: { flex: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md },
  scrollContent: { paddingBottom: spacing.xxl, gap: spacing.md },
  feature: { minHeight: 176, flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: 23, backgroundColor: colors.surface.raised, borderWidth: 1, borderColor: colors.border.default, overflow: "hidden" },
  featureOrb: { width: 78, height: 118, borderRadius: 42, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  featureCopy: { flex: 1 }, featureEyebrow: { fontFamily: SVATypography.fontFamily.mono, fontSize: 8, letterSpacing: 1.1, marginBottom: 5 },
  featureTitle: { fontFamily: SVATypography.fontFamily.displayStrong, fontSize: 23, lineHeight: 25 }, featureText: { fontFamily: SVATypography.fontFamily.body, fontSize: 11, lineHeight: 16, marginTop: 4 },
  featureAction: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 9 }, featureActionText: { fontFamily: SVATypography.fontFamily.bodyStrong, fontSize: 11 },
  chipRow: { gap: spacing.xs, paddingRight: spacing.md }, chip: { height: 35, borderWidth: 1, borderRadius: 18, paddingHorizontal: 13, justifyContent: "center" }, chipText: { fontFamily: SVATypography.fontFamily.bodyMedium, fontSize: 11 },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2 }, sectionTitle: { color: colors.text.primary, fontFamily: SVATypography.fontFamily.displayStrong, fontSize: 23 }, count: { color: colors.text.secondary, fontFamily: SVATypography.fontFamily.mono, fontSize: 9 },
  grid: { gap: spacing.sm }, twoColumns: { flexDirection: "row", flexWrap: "wrap" }, gridTile: { width: "48.5%" },
  empty: { minHeight: 190, alignItems: "center", justifyContent: "center", padding: spacing.lg, borderRadius: 20, backgroundColor: colors.surface.base, borderWidth: 1, borderColor: colors.border.muted }, emptyIcon: { width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm }, emptyTitle: { color: colors.text.primary, fontFamily: SVATypography.fontFamily.displayStrong, fontSize: 20 }, emptyText: { color: colors.text.secondary, fontFamily: SVATypography.fontFamily.body, fontSize: 12, textAlign: "center", marginTop: 4 },
});
