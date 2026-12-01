import { z } from "zod";
import i18n from "@/i18n/i18n";

export const HABIT_COLORS = [
  "#f97316", "#ef4444", "#ec4899", "#a855f7", "#8b5cf6", "#3b82f6",
  "#0ea5e9", "#14b8a6", "#22c55e", "#84cc16", "#eab308", "#64748b",
];

export const habitFormSchema = z.object({
  title: z.string().trim().min(1, { error: () => i18n.t("habits.validation.titleRequired") }).max(60, { error: () => i18n.t("habits.validation.titleTooLong") }),
  color: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: () => i18n.t("habits.validation.pickStart") }),
  hasDuration: z.boolean(),
  durationValue: z.number().int({ error: () => i18n.t("habits.validation.wholeNumber") }).min(1, { error: () => i18n.t("habits.validation.atLeast", { min: 1 }) }).max(999, { error: () => i18n.t("habits.validation.tooLong") }),
  durationUnit: z.enum(["day", "week", "month"]),
});

export type HabitFormValues = z.infer<typeof habitFormSchema>;
