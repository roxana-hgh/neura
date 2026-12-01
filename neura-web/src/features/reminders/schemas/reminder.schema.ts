import { z } from "zod";
import i18n from "@/i18n/i18n";

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

export const reminderFormSchema = z
  .object({
    title: z.string().trim().min(1, { error: () => i18n.t("reminders.validation.titleRequired") }).max(200, { error: () => i18n.t("reminders.validation.titleTooLong") }),
    description: z.string().max(1000, { error: () => i18n.t("reminders.validation.tooLong") }),
    date: z.string().regex(DAY_KEY, { error: () => i18n.t("reminders.validation.pickDate") }),
    time: z.string().regex(/^\d{2}:\d{2}$/, { error: () => i18n.t("reminders.validation.pickTime") }),
    repeat: z.enum(["none", "daily", "weekly", "monthly", "yearly"]),
    interval: z.number().int({ error: () => i18n.t("reminders.validation.wholeNumber") }).min(1, { error: () => i18n.t("reminders.validation.atLeast", { min: 1 }) }).max(365, { error: () => i18n.t("reminders.validation.tooLarge") }),
    weekdays: z.array(z.number().int().min(0).max(6)),
    hasEnd: z.boolean(),
    endDate: z.string(),
  })
  .refine((v) => !v.hasEnd || v.repeat === "none" || (DAY_KEY.test(v.endDate) && v.endDate >= v.date), {
    error: () => i18n.t("reminders.validation.endAfterStart"),
    path: ["endDate"],
  });

export type ReminderFormValues = z.infer<typeof reminderFormSchema>;
