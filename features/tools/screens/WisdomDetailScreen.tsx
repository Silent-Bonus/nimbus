import React, { useContext, useEffect, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import ThemeContext from "@/contexts/ThemeContext";
import ScreenHeader from "@/components/layout/ScreenHeader";
import { ScreenView } from "@/components/ui/theme-components/ScreenView";
import { ROUTES } from "@/constants/routes";
import { SVATypography } from "@/theme/typography";
import type { TypographyTokens } from "@/theme/types";
import type { WisdomCard } from "@/features/tools/data/wisdomCards";
import { getSavedWisdomIds, getWisdomCard, getWisdomCards, recordWisdomView, saveWisdomCard } from "@/features/tools/services/wisdomService";

export default function WisdomDetailScreen() {
  const { wisdomId } = useLocalSearchParams<{ wisdomId: string }>();
  const cardSlug = Array.isArray(wisdomId) ? wisdomId[0] : wisdomId ?? "";
  const { svaColors, spacing, svaTypography } = useContext(ThemeContext);
  const styles = useMemo(() => makeStyles(svaColors, spacing, svaTypography), [svaColors, spacing, svaTypography]);
  const [card, setCard] = useState<WisdomCard | null>(null);
  const [cards, setCards] = useState<WisdomCard[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [helpful, setHelpful] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    setCard(null);
    setRevealed(false);
    setHelpful(null);
    void Promise.all([getWisdomCard(cardSlug), getWisdomCards(), getSavedWisdomIds()]).then(([nextCard, list, ids]) => {
      if (!active) return;
      setCard(nextCard);
      setCards(list);
      setSavedIds([...ids, ...(nextCard.isSaved ? [nextCard.id] : [])]);
      void recordWisdomView(nextCard.id).catch((error) => console.warn("Unable to record Wisdom card view", error));
    }).catch((error) => console.warn("Unable to load Wisdom card", error));
    return () => { active = false; };
  }, [cardSlug]);

  if (!card) {
    return <ScreenView bgColor={svaColors.bg.base}><Text style={{ color: svaColors.text.secondary }}>Opening your Wisdom card…</Text></ScreenView>;
  }

  const saved = savedIds.includes(card.id);
  const toggle = async () => {
    const nextSaved = !saved;
    await saveWisdomCard(card.id, nextSaved);
    setSavedIds((current) => nextSaved ? [...current, card.id] : current.filter((id) => id !== card.id));
  };
  const cardIndex = cards.findIndex((item) => item.id === card.id);
  const nextCard = cards[(cardIndex + 1 + cards.length) % cards.length] ?? card;

  return (
    <ScreenView bgColor={svaColors.bg.base} padding={0} style={styles.screen}>
      <View style={styles.content}>
        <ScreenHeader
          title="Wisdom"
          subtitle="A quiet guide for everyday life."
          onBack={() => router.back()}
          rightActions={[{
            icon: saved ? "heart" : "heart-outline",
            iconColor: saved ? svaColors.brand.primary : svaColors.text.primary,
            accessibilityLabel: saved ? "Remove saved card" : "Save card",
            onPress: () => void toggle(),
          }]}
        />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={[styles.hero, { backgroundColor: svaColors.surface.raised, borderColor: svaColors.border.default, shadowColor: svaColors.shadow.default }]}>
            <LinearGradient
              colors={[rgbaFromHex(card.accent, 0.14), rgbaFromHex(card.accent, 0.045), svaColors.surface.raised]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View pointerEvents="none" style={[styles.heroHalo, { borderColor: rgbaFromHex(card.accent, 0.09) }]} />
            <View style={styles.heroTop}>
              <View style={[styles.categoryPill, { backgroundColor: `${card.accent}1C` }]}>
                <View style={[styles.categoryDot, { backgroundColor: card.accent }]} />
                <Text style={[styles.categoryText, { color: card.accent }]}>{card.category}</Text>
              </View>
              <Text style={[styles.timeText, { color: svaColors.text.secondary }]}>{card.readTime} sec read</Text>
            </View>
            <View style={[styles.heroIcon, { backgroundColor: `${card.accent}22` }]}><Ionicons name={card.icon as keyof typeof Ionicons.glyphMap} size={25} color={card.accent} /></View>
            <Text style={[styles.title, { color: svaColors.text.primary }]}>{card.title}</Text>
            <Text style={[styles.preview, { color: svaColors.text.secondary }]}>{card.preview}</Text>
          </View>

          {card.reveal ? (
            <Pressable accessibilityRole="button" accessibilityLabel={revealed ? "Hide explanation" : "Reveal explanation"} onPress={() => setRevealed((value) => !value)} style={[styles.revealCard, { backgroundColor: svaColors.surface.base, borderColor: `${card.accent}55` }]}>
              <Text style={[styles.sectionEyebrow, { color: card.accent }]}>{revealed ? "THE EXPLANATION" : "MYTH OR FACT?"}</Text>
              <Text style={[styles.revealStatement, { color: svaColors.text.primary }]}>{card.reveal.statement}</Text>
              {revealed ? <Text style={[styles.body, { color: svaColors.text.secondary }]}>{card.reveal.explanation}</Text> : <View style={[styles.revealAction, { backgroundColor: `${card.accent}20` }]}><Text style={[styles.revealActionText, { color: card.accent }]}>Tap to reveal</Text><Ionicons name="arrow-down" size={15} color={card.accent} /></View>}
            </Pressable>
          ) : null}

          {card.sections.map((section, sectionIndex) => (
            <View key={`${card.id}-section-${sectionIndex}`} style={styles.section}>
              {section.title ? <Text style={[styles.sectionTitle, { color: svaColors.text.primary }]}>{section.title}</Text> : null}
              {section.body ? <Text style={[styles.body, { color: svaColors.text.secondary }]}>{section.body}</Text> : null}
              {section.items?.map((item, itemIndex) => (
                <View key={`${itemIndex}-${item}`} style={[styles.listItem, { borderColor: svaColors.border.muted }]}>
                  <View style={[styles.listNumber, { backgroundColor: `${card.accent}25` }]}><Text style={[styles.listNumberText, { color: card.accent }]}>{String(itemIndex + 1).padStart(2, "0")}</Text></View>
                  <Text style={[styles.listText, { color: svaColors.text.primary }]}>{item}</Text>
                </View>
              ))}
              {section.groups ? <View style={styles.groups}>{section.groups.map((group) => (
                <View key={group.title} style={[styles.groupCard, { backgroundColor: `${group.color}20`, borderColor: `${group.color}55` }]}>
                  <View style={[styles.groupMark, { backgroundColor: group.color }]} />
                  <Text style={[styles.groupTitle, { color: svaColors.text.primary }]}>{group.title}</Text>
                  <Text style={[styles.groupDetail, { color: svaColors.text.secondary }]}>{group.detail}</Text>
                </View>
              ))}</View> : null}
            </View>
          ))}

          <View style={[styles.feedback, { backgroundColor: svaColors.surface.base, borderColor: svaColors.border.muted }]}>
            <Text style={[styles.feedbackTitle, { color: svaColors.text.primary }]}>{helpful === null ? "Was this helpful?" : "Thanks for sharing."}</Text>
            {helpful === null ? <View style={styles.feedbackActions}>
              {[true, false].map((value) => <Pressable key={String(value)} onPress={() => setHelpful(value)} style={[styles.feedbackButton, { borderColor: svaColors.border.default }]}><Ionicons name={value ? "thumbs-up-outline" : "thumbs-down-outline"} size={16} color={svaColors.text.secondary} /><Text style={[styles.feedbackText, { color: svaColors.text.secondary }]}>{value ? "Yes" : "Not quite"}</Text></Pressable>)}
            </View> : <Text style={[styles.body, { color: svaColors.text.secondary }]}>Your feedback helps us make these guides more useful.</Text>}
          </View>

          <Pressable accessibilityRole="button" onPress={() => router.replace({ pathname: ROUTES.AUTH.TOOLS_WISDOM_DETAIL as never, params: { wisdomId: nextCard.id } })} style={[styles.nextButton, { backgroundColor: svaColors.brand.primary }]}>
            <View style={styles.nextCopy}><Text style={styles.nextEyebrow}>UP NEXT</Text><Text style={styles.nextTitle} numberOfLines={1}>{nextCard.title}</Text></View>
            <Ionicons name="arrow-forward" size={18} color={svaColors.button.primary.text} />
          </Pressable>
        </ScrollView>
      </View>
    </ScreenView>
  );
}

const makeStyles = (colors: any, spacing: any, typography?: TypographyTokens) => {
  const display = typography?.fontFamily.displayStrong ?? SVATypography.fontFamily.displayStrong;
  const body = typography?.fontFamily.body ?? SVATypography.fontFamily.body;
  const bodyMedium = typography?.fontFamily.bodyMedium ?? SVATypography.fontFamily.bodyMedium;
  const bodyStrong = typography?.fontFamily.bodyStrong ?? SVATypography.fontFamily.bodyStrong;
  const mono = typography?.fontFamily.mono ?? SVATypography.fontFamily.mono;

  return StyleSheet.create({
  screen: { flex: 1 }, content: { flex: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md }, scrollContent: { paddingBottom: spacing.xxl, gap: spacing.md },
  hero: { position: "relative", borderWidth: 1, borderRadius: 28, padding: spacing.lg, overflow: "hidden", shadowOpacity: 0.2, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 7 },
  heroHalo: { position: "absolute", width: 180, height: 180, borderRadius: 90, borderWidth: 1, top: -112, right: -74 },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, categoryPill: { flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 8 }, categoryDot: { width: 7, height: 7, borderRadius: 4 }, categoryText: { fontFamily: bodyMedium, fontSize: 11, letterSpacing: 0.15 }, timeText: { fontFamily: mono, fontSize: 9, letterSpacing: 0.1 },
  heroIcon: { width: 52, height: 52, borderRadius: 18, alignItems: "center", justifyContent: "center", marginTop: spacing.xl, marginBottom: spacing.md, borderWidth: 1, borderColor: "rgba(255,255,255,0.045)" }, title: { fontFamily: display, fontSize: 34, lineHeight: 38, letterSpacing: -0.35 }, preview: { fontFamily: body, fontSize: 14, lineHeight: 22, marginTop: spacing.xs, maxWidth: "94%" },
  section: { gap: spacing.sm, paddingHorizontal: 2 }, sectionTitle: { fontFamily: display, fontSize: 24, lineHeight: 29 }, body: { fontFamily: body, fontSize: 13, lineHeight: 21 }, listItem: { flexDirection: "row", alignItems: "flex-start", gap: 11, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 11 }, listNumber: { width: 28, height: 28, borderRadius: 10, alignItems: "center", justifyContent: "center" }, listNumberText: { fontFamily: mono, fontSize: 9 }, listText: { flex: 1, fontFamily: body, fontSize: 13, lineHeight: 20, paddingTop: 3 },
  groups: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }, groupCard: { minWidth: "31%", flexGrow: 1, flexBasis: "31%", minHeight: 104, borderWidth: 1, borderRadius: 16, padding: 11, justifyContent: "flex-end" }, groupMark: { position: "absolute", top: 12, left: 12, width: 19, height: 19, borderRadius: 7, opacity: 0.9 }, groupTitle: { fontFamily: bodyStrong, fontSize: 11, marginBottom: 3 }, groupDetail: { fontFamily: body, fontSize: 9, lineHeight: 13 },
  revealCard: { borderWidth: 1, borderRadius: 20, padding: spacing.md, gap: spacing.sm }, sectionEyebrow: { fontFamily: mono, fontSize: 9, letterSpacing: 1 }, revealStatement: { fontFamily: display, fontSize: 23, lineHeight: 28 }, revealAction: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12 }, revealActionText: { fontFamily: bodyStrong, fontSize: 11 },
  feedback: { borderWidth: 1, borderRadius: 18, padding: spacing.md, gap: spacing.sm }, feedbackTitle: { fontFamily: bodyStrong, fontSize: 13 }, feedbackActions: { flexDirection: "row", gap: spacing.xs }, feedbackButton: { flexDirection: "row", alignItems: "center", gap: 7, borderWidth: 1, borderRadius: 13, paddingHorizontal: 11, paddingVertical: 8 }, feedbackText: { fontFamily: bodyMedium, fontSize: 11 },
  nextButton: { minHeight: 62, borderRadius: 18, paddingHorizontal: spacing.md, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, nextCopy: { flex: 1, paddingRight: spacing.md }, nextEyebrow: { color: colors.button.primary.text, opacity: 0.7, fontFamily: mono, fontSize: 8, letterSpacing: 1 }, nextTitle: { color: colors.button.primary.text, fontFamily: bodyStrong, fontSize: 13, marginTop: 2 },
  });
};

function rgbaFromHex(hex: string, alpha: number): string {
  const value = hex.replace("#", "");
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}
