import i18n from "@/i18n/i18n";
import type { colors } from "@/types/color";

interface ShoppingColorStyle {
  label: string;
  /** Solid swatch / dot */
  swatch: string;
  /** Soft icon tile */
  tile: string;
  /** Progress bar fill */
  bar: string;
}

// Full class strings, so Tailwind sees them at build time
export const SHOPPING_COLORS: Record<colors, ShoppingColorStyle> = {
  green: { get label() { return i18n.t("common.colors.green"); }, swatch: "bg-emerald-500", tile: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", bar: "bg-emerald-500" },
  blue: { get label() { return i18n.t("common.colors.blue"); }, swatch: "bg-sky-500", tile: "bg-sky-500/10 text-sky-600 dark:text-sky-400", bar: "bg-sky-500" },
  orange: { get label() { return i18n.t("common.colors.orange"); }, swatch: "bg-orange-500", tile: "bg-orange-500/10 text-orange-600 dark:text-orange-400", bar: "bg-orange-500" },
  yellow: { get label() { return i18n.t("common.colors.yellow"); }, swatch: "bg-amber-400", tile: "bg-amber-400/15 text-amber-600 dark:text-amber-400", bar: "bg-amber-400" },
  red: { get label() { return i18n.t("common.colors.red"); }, swatch: "bg-rose-500", tile: "bg-rose-500/10 text-rose-600 dark:text-rose-400", bar: "bg-rose-500" },
  pink: { get label() { return i18n.t("common.colors.pink"); }, swatch: "bg-pink-500", tile: "bg-pink-500/10 text-pink-600 dark:text-pink-400", bar: "bg-pink-500" },
  purple: { get label() { return i18n.t("common.colors.purple"); }, swatch: "bg-violet-500", tile: "bg-violet-500/10 text-violet-600 dark:text-violet-400", bar: "bg-violet-500" },
  gray: { get label() { return i18n.t("common.colors.gray"); }, swatch: "bg-zinc-400", tile: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400", bar: "bg-zinc-400" },
};

export const SHOPPING_COLOR_OPTIONS = Object.keys(SHOPPING_COLORS) as colors[];

export const getShoppingColor = (color: string | null | undefined) =>
  SHOPPING_COLORS[color as colors] ?? SHOPPING_COLORS.green;
