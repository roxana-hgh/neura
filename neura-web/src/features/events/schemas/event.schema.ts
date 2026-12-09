import { z } from "zod";
import i18n from "@/i18n/i18n";
import { EVENT_COLOR_OPTIONS } from "@/features/events/lib/eventColors";

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

export const eventFormSchema = z
  .object({
    title: z.string().trim()
      .min(1, { error: () => i18n.t("events.validation.titleRequired") })
      .max(200, { error: () => i18n.t("events.validation.titleTooLong") }),
    description: z.string().max(2000, { error: () => i18n.t("events.validation.tooLong") }),
    location: z.string().max(200, { error: () => i18n.t("events.validation.tooLong") }),
    color: z.enum(EVENT_COLOR_OPTIONS),
    allDay: z.boolean(),
    startDate: z.string().regex(DAY_KEY, { error: () => i18n.t("events.validation.pickDate") }),
    startTime: z.string().regex(TIME, { error: () => i18n.t("events.validation.pickTime") }),
    endDate: z.string().regex(DAY_KEY, { error: () => i18n.t("events.validation.pickDate") }),
    endTime: z.string().regex(TIME, { error: () => i18n.t("events.validation.pickTime") }),
    remind: z.string(),
    repeat: z.enum(["none", "daily", "weekly", "monthly", "yearly"]),
    interval: z.number()
      .int({ error: () => i18n.t("events.validation.wholeNumber") })
      .min(1, { error: () => i18n.t("events.validation.atLeast", { min: 1 }) })
      .max(365, { error: () => i18n.t("events.validation.tooLarge") }),
    weekdays: z.array(z.number().int().min(0).max(6)),
    hasRepeatEnd: z.boolean(),
    repeatEndDate: z.string(),
  })
  .refine(
    // "yyyy-MM-dd HH:mm" strings compare in time order
    (v) => (v.allDay ? v.endDate >= v.startDate : `${v.endDate} ${v.endTime}` > `${v.startDate} ${v.startTime}`),
    { error: () => i18n.t("events.validation.endAfterStart"), path: ["endDate"] },
  )
  .refine((v) => !v.hasRepeatEnd || v.repeat === "none" || (DAY_KEY.test(v.repeatEndDate) && v.repeatEndDate >= v.startDate), {
    error: () => i18n.t("events.validation.repeatEndAfterStart"),
    path: ["repeatEndDate"],
  });

export type EventFormValues = z.infer<typeof eventFormSchema>;
