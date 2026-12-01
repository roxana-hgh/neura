import { z } from "zod";
import i18n from "@/i18n/i18n";

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
const isNum = (s: string) => s.trim() !== "" && Number.isFinite(Number(s));

export const goalFormSchema = z
  .object({
    title: z.string().trim().min(1, { error: () => i18n.t("goals.validation.nameRequired") }).max(120, { error: () => i18n.t("goals.validation.titleTooLong") }),
    successCriteria: z.string().max(300, { error: () => i18n.t("goals.validation.tooLong") }),
    description: z.string().max(2000, { error: () => i18n.t("goals.validation.tooLong") }),
    category: z.string().max(40, { error: () => i18n.t("goals.validation.tooLong") }),
    color: z.enum(["blue", "green", "red", "yellow", "orange", "pink", "purple", "gray"]),
    period: z.enum(["weekly", "monthly", "quarterly", "half_year", "yearly", "custom"]),
    startDate: z.string().regex(DAY_KEY, { error: () => i18n.t("goals.validation.pickStart") }),
    endDate: z.string().regex(DAY_KEY, { error: () => i18n.t("goals.validation.pickEnd") }),
    metric: z.enum(["numeric", "milestone", "task", "manual"]),
    // number inputs are kept as text so an empty field isn't NaN
    startValue: z.string(),
    targetValue: z.string(),
    unit: z.string().max(20, { error: () => i18n.t("goals.validation.tooLong") }),
    presets: z.array(z.enum(["review", "checkin", "deadline"])),
  })
  .refine((v) => v.endDate >= v.startDate, { error: () => i18n.t("goals.validation.endsBeforeStart"), path: ["endDate"] })
  .refine((v) => v.metric !== "numeric" || isNum(v.targetValue), { error: () => i18n.t("goals.validation.enterTarget"), path: ["targetValue"] })
  .refine((v) => v.metric !== "numeric" || v.startValue.trim() === "" || isNum(v.startValue), {
    error: () => i18n.t("goals.validation.mustBeNumber"), path: ["startValue"],
  })
  .refine((v) => v.metric !== "numeric" || !isNum(v.targetValue) || Number(v.targetValue) !== Number(v.startValue || 0), {
    error: () => i18n.t("goals.validation.targetDiffers"), path: ["targetValue"],
  });

export type GoalFormValues = z.infer<typeof goalFormSchema>;

/** Edit form for a task on the goal page. `dueDate` is "" or "yyyy-MM-dd". */
export const goalTaskFormSchema = z.object({
  title: z.string().trim().min(1, { error: () => i18n.t("goals.validation.taskNameRequired") }).max(100, { error: () => i18n.t("goals.validation.titleTooLong") }),
  description: z.string().max(1000, { error: () => i18n.t("goals.validation.tooLong") }),
  priority: z.enum(["low", "medium", "high"]),
  dueDate: z.union([z.literal(""), z.string().regex(DAY_KEY, { error: () => i18n.t("goals.validation.pickValidDate") })]),
  showInTasks: z.boolean(),
});

export type GoalTaskFormValues = z.infer<typeof goalTaskFormSchema>;
