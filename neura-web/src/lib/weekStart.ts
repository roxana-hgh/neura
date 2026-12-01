import { addDays, format, startOfWeek, type Locale } from "date-fns";
import { currentLanguage } from "@/i18n/i18n";

/** First day of the week, as date-fns `weekStartsOn`: 6 = Saturday, 0 = Sunday, 1 = Monday. */
export type WeekStartsOn = 0 | 1 | 6;

export const DEFAULT_WEEK_STARTS_ON: WeekStartsOn = 1;

/** Names come from date-fns in the active language: `getWeekdayLabels(value, "EEEE", locale)[0]` */
export const WEEK_START_OPTIONS: WeekStartsOn[] = [6, 0, 1];

/** Name of weekday `day` (0 = Sunday … 6 = Saturday, like `Date.getDay()`) in the active language. */
export function weekdayName(day: number, pattern = "EEE"): string {
  return format(addDays(new Date(2024, 0, 7), day), pattern); // 2024-01-07 is a Sunday
}

/** Shortest label for weekday toggles: "Mo" in English, "د" in Persian. */
export function weekdayMin(day: number): string {
  return weekdayName(day, currentLanguage() === "fa" ? "EEEEE" : "EEEEEE");
}

/** Weekday names in display order for the given week start, e.g. "EEE" → ["Mon", "Tue", …].
 *  Pass the date-fns `locale` from `useLanguage().dateLocale` for translated names. */
export function getWeekdayLabels(weekStartsOn: WeekStartsOn, pattern = "EEE", locale?: Locale): string[] {
  const first = startOfWeek(new Date(), { weekStartsOn });
  // Persian "EEEEEE" is "3ش"-style; the one-letter narrow form reads better
  const p = pattern === "EEEEEE" && currentLanguage() === "fa" ? "EEEEE" : pattern;
  return Array.from({ length: 7 }, (_, i) => format(addDays(first, i), p, { locale }));
}
