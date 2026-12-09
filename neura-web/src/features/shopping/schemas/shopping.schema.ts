import { z } from "zod";
import i18n from "@/i18n/i18n";
import { normalizeDigits } from "@/features/shopping/lib/shoppingText";

export const ShoppingListSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t("shopping.validation.listNameRequired") })
    .max(60, { error: () => i18n.t("shopping.validation.max", { max: 60 }) }),
  color: z.enum(["blue", "green", "red", "yellow", "orange", "pink", "purple", "gray"]),
});

export type ShoppingListFormValues = z.infer<typeof ShoppingListSchema>;

/** Text field → number or null; accepts Persian digits and "1,500" */
const numberField = z
  .string()
  .transform((v) => normalizeDigits(v).replace(/[\s,٬']/g, "").trim())
  .refine((v) => v === "" || (Number.isFinite(Number(v)) && Number(v) >= 0), {
    error: () => i18n.t("shopping.validation.number"),
  })
  .transform((v) => (v === "" ? null : Number(v)));

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: () => i18n.t("shopping.validation.max", { max }) })
    .transform((v) => v || null);

export const ShoppingItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t("shopping.validation.itemNameRequired") })
    .max(120, { error: () => i18n.t("shopping.validation.max", { max: 120 }) }),
  quantity: numberField,
  unit: optional(20),
  category: optional(40),
  price: numberField,
  note: optional(500),
});

export type ShoppingItemFormInput = z.input<typeof ShoppingItemSchema>;
export type ShoppingItemFormValues = z.output<typeof ShoppingItemSchema>;
