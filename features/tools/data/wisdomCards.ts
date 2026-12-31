export type WisdomCategory = {
  id: number;
  title: string;
  slug: string;
  description: string;
  cover_image: string | null;
  sort_order: number;
};

export type WisdomSection = {
  title?: string;
  body?: string;
  items?: string[];
  groups?: { title: string; detail: string; color: string }[];
};

export type WisdomCard = {
  id: string;
  numericId: number;
  title: string;
  category: string;
  categorySlug: string;
  preview: string;
  readTime: number;
  format: "guide" | "checklist" | "myth";
  accent: string;
  icon: string;
  sections: WisdomSection[];
  reveal?: { statement: string; explanation: string };
  isSaved: boolean;
  coverImage: string | null;
};

export type WisdomApiCard = {
  id: number;
  title: string;
  slug: string;
  category: string;
  card_type: string;
  front_text: string;
  back_content?: {
    sections?: { title?: string; body?: string; items?: string[] }[];
    points?: string[];
    tip?: string;
    statement?: string;
    explanation?: string;
  };
  cover_image: string | null;
  tags?: string[];
  dietary_preferences?: string[];
  dosha_alignment?: string[];
  reading_time_seconds?: number;
  source?: string;
  published_at?: string;
  is_saved?: boolean;
};

const CATEGORY_ACCENTS: Record<string, { color: string; icon: string }> = {
  "food-fundamentals": { color: "#88A9C8", icon: "nutrition-outline" },
  "vegetable-guide": { color: "#94B889", icon: "leaf-outline" },
  "eating-out": { color: "#DFAF77", icon: "restaurant-outline" },
  "everyday-habits": { color: "#D49AA0", icon: "sunny-outline" },
  "travel-and-celebrations": { color: "#B8A2D4", icon: "airplane-outline" },
};

export function mapWisdomApiCard(
  card: WisdomApiCard,
  categories: WisdomCategory[] = []
): WisdomCard {
  const category = categories.find((item) => item.slug === card.category);
  const theme = CATEGORY_ACCENTS[card.category] ?? {
    color: "#A3BE8C",
    icon: "sparkles-outline",
  };
  const content = card.back_content ?? {};
  let sections: WisdomSection[] = (content.sections ?? []).map((section) => ({
    title: section.title,
    body: section.body,
    items: section.items,
  }));

  const vegetableGroups = content.sections ?? [];
  if (
    card.category === "vegetable-guide" &&
    vegetableGroups.length >= 3 &&
    vegetableGroups.slice(0, 3).every((section) => /leafy|other|starchy/i.test(section.title ?? ""))
  ) {
    sections = [{
      title: "Three easy ways to think about vegetables",
      groups: vegetableGroups.slice(0, 3).map((section, index) => ({
        title: section.title ?? "Vegetables",
        detail: section.items?.join(", ") ?? section.body ?? "",
        color: ["#779D6E", "#D69A6B", "#BFA875"][index],
      })),
    }];
  }

  if (content.points?.length) {
    sections.push({ title: sections.length ? undefined : "A few things to try", items: content.points });
  }
  if (content.tip) sections.push({ body: content.tip });

  return {
    id: card.slug,
    numericId: card.id,
    title: card.title,
    category: category?.title ?? card.category.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
    categorySlug: card.category,
    preview: card.front_text,
    readTime: card.reading_time_seconds ?? 20,
    format: card.card_type === "checklist" ? "checklist" : card.card_type.includes("myth") ? "myth" : "guide",
    accent: theme.color,
    icon: theme.icon,
    sections,
    reveal: content.explanation
      ? { statement: content.statement ?? card.front_text, explanation: content.explanation }
      : undefined,
    isSaved: Boolean(card.is_saved),
    coverImage: card.cover_image,
  };
}
