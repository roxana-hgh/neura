import { z } from "zod";
import i18n from "@/i18n/i18n";

export const TaskSchema = z.object({
  title: z
    .string()
    .min(1, { error: () => i18n.t("tasks.validation.titleRequired") })
    .max(100, { error: () => i18n.t("tasks.validation.titleMax", { max: 100 }) }),

  priority: z.enum(["low", "medium", "high"], { error: () => i18n.t("tasks.validation.priorityInvalid") }),

  description: z
    .string()
    .max(500, { error: () => i18n.t("tasks.validation.descriptionMax", { max: 500 }) })
    .nullable()
    .optional()
    .transform((val) => val ?? null),

  due_date: z
    .string()
    .nullable()
    .optional()
    .transform((val) => val ?? null),

  due_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: () => i18n.t("tasks.validation.timeInvalid") })
    .nullable()
    .optional()
    .transform((val) => val ?? null),

  list_id: z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((val) => val ?? null),

  tag_ids: z.array(z.string()).optional(),

  // a repeating task needs a due date; TaskForm fills today when none is picked
  repeat: z.enum(["none", "daily", "weekly", "monthly", "yearly"]).optional(),
  repeat_interval: z
    .number({ error: () => i18n.t("tasks.validation.enterNumber") })
    .int({ error: () => i18n.t("tasks.validation.wholeNumber") })
    .min(1, { error: () => i18n.t("tasks.validation.atLeast", { min: 1 }) })
    .max(365, { error: () => i18n.t("tasks.validation.atMost", { max: 365 }) })
    .optional(),
  repeat_weekdays: z.array(z.number().int().min(0).max(6)).optional(),
  repeat_until: z.string().nullable().optional(),
});

export type TaskFormInput = z.input<typeof TaskSchema>;
export type TaskFormValues = z.output<typeof TaskSchema>;