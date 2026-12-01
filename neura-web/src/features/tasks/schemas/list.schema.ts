import { z } from "zod";
import i18n from "@/i18n/i18n";

const colorValues = [
  "blue",
  "green",
  "red",
  "yellow",
  "orange",
  "pink",
  "purple",
  "gray",
] as const;

export const ListSchema = z.object({
  name: z
    .string()
    .min(1, { error: () => i18n.t("tasks.validation.listNameRequired") })
    .max(50, { error: () => i18n.t("tasks.validation.listNameMax", { max: 50 }) }),

  color: z.enum(colorValues, { error: () => i18n.t("tasks.validation.colorRequired") }),

  description: z
    .string()
    .max(500, { error: () => i18n.t("tasks.validation.descriptionMax", { max: 500 }) })
    .nullable()
    .optional()
    .transform((val) => val ?? null),
});

export type ListFormInput = z.input<typeof ListSchema>;
export type ListFormValues = z.output<typeof ListSchema>;