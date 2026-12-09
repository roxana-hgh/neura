import type { colors } from "@/types/color";
import i18n from "@/i18n/i18n";

interface EventColorStyle {
  label: string;
  /** Solid fill: picker dots, the bar at the start of a row */
  solid: string;
  /** Tinted block with readable text: calendar chips */
  chip: string;
}

const style = (name: colors, solid: string, chip: string): EventColorStyle => ({
  get label() { return i18n.t(`common.colors.${name}`); },
  solid,
  chip,
});

export const EVENT_COLORS: Record<colors, EventColorStyle> = {
  blue: style("blue", "bg-blue-500", "bg-blue-500/12 text-blue-700 dark:text-blue-300"),
  green: style("green", "bg-emerald-500", "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"),
  purple: style("purple", "bg-violet-500", "bg-violet-500/12 text-violet-700 dark:text-violet-300"),
  pink: style("pink", "bg-pink-500", "bg-pink-500/12 text-pink-700 dark:text-pink-300"),
  red: style("red", "bg-rose-500", "bg-rose-500/12 text-rose-700 dark:text-rose-300"),
  orange: style("orange", "bg-orange-500", "bg-orange-500/12 text-orange-700 dark:text-orange-300"),
  yellow: style("yellow", "bg-amber-400", "bg-amber-400/15 text-amber-700 dark:text-amber-300"),
  gray: style("gray", "bg-zinc-400", "bg-zinc-500/12 text-zinc-700 dark:text-zinc-300"),
};

export const EVENT_COLOR_OPTIONS = Object.keys(EVENT_COLORS) as [colors, ...colors[]];

export const eventColor = (color: string | null | undefined) => EVENT_COLORS[color as colors] ?? EVENT_COLORS.blue;
