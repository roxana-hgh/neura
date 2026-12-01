import { z } from "zod";
import i18n from "@/i18n/i18n";

export const MAX_ASSISTANT_INSTRUCTIONS = 1000;

// Messages are functions so they are translated when validation runs, in the current language
export const profileFormSchema = z.object({
  name: z.string().trim().min(1, { error: () => i18n.t("validation.nameRequired") }).max(60, { error: () => i18n.t("validation.nameTooLong") }),
  age: z
    .string()
    .optional()
    .refine((val) => !val || (Number(val) >= 13 && Number(val) <= 120), {
      error: () => i18n.t("validation.invalidAge"),
    }),
  job: z.string().trim().max(80, { error: () => i18n.t("validation.tooLong") }).optional(),
  gender: z.enum(["male", "female", "non_binary", "prefer_not_to_say"]).optional(),
  assistantInstructions: z
    .string()
    .trim()
    .max(MAX_ASSISTANT_INSTRUCTIONS, {
      error: () => i18n.t("validation.maxChars", { max: MAX_ASSISTANT_INSTRUCTIONS }),
    })
    .optional(),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;