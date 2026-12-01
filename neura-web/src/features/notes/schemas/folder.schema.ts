import { z } from "zod";
import i18n from "@/i18n/i18n";

export const FolderSchema = z.object({
  name: z.string().trim().min(1, { error: () => i18n.t("notes.validation.folderNameRequired") }).max(60, { error: () => i18n.t("notes.validation.folderNameMax", { max: 60 }) }),
  color: z.enum(["blue", "green", "red", "yellow", "orange", "pink", "purple", "gray"]),
  /** "none" = not linked to a goal */
  goalId: z.string(),
});

export type FolderFormValues = z.infer<typeof FolderSchema>;
