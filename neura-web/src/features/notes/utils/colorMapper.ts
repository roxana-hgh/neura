import type { colors } from "@/types/color";
import i18n from "@/i18n/i18n";

interface NoteColorStyle {
  label: string;
  /** Solid dot used in pickers and color tags */
  swatch: string;
}

export const NOTE_COLORS: Record<colors, NoteColorStyle> = {
  gray: {
    get label() { return i18n.t("notes.colorDefault"); },
    swatch: "bg-zinc-400",
  },
  yellow: {
    get label() { return i18n.t("common.colors.yellow"); },
    swatch: "bg-yellow-400",
  },
  orange: {
    get label() { return i18n.t("common.colors.orange"); },
    swatch: "bg-orange-400",
  },
  red: {
    get label() { return i18n.t("common.colors.red"); },
    swatch: "bg-red-400",
  },
  pink: {
    get label() { return i18n.t("common.colors.pink"); },
    swatch: "bg-pink-400",
  },
  purple: {
    get label() { return i18n.t("common.colors.purple"); },
    swatch: "bg-purple-400",
  },
  blue: {
    get label() { return i18n.t("common.colors.blue"); },
    swatch: "bg-blue-400",
  },
  green: {
    get label() { return i18n.t("common.colors.green"); },
    swatch: "bg-green-400",
  },
};

export const NOTE_COLOR_OPTIONS = Object.keys(NOTE_COLORS) as colors[];

/** Older notes may carry "default" or an unknown value from the API */
export const getNoteColor = (color: string | null | undefined): NoteColorStyle =>
  NOTE_COLORS[color as colors] ?? NOTE_COLORS.gray;
