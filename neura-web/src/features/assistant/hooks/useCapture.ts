import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import { api } from "@/lib/api";
import i18n, { currentLanguage } from "@/i18n/i18n";
import { TOOL_ACTIONS } from "@/features/assistant/lib/toolActions";
import { toCommitItem } from "@/features/assistant/lib/captureKinds";
import type { ToolAction } from "@/features/assistant/hooks/useAssistant";
import type { CaptureItem, CaptureParseResponse } from "@/features/assistant/types/capture";

export interface ParsedCapture {
  ask: boolean;
  items: CaptureItem[];
}

/** The server's friendly message (busy, rate limit), else a generic one. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const captureErrorMessage = (error: any): string =>
  error?.response?.data?.message ?? i18n.t("assistant.capture.failed");

/** One small AI call: free text → typed items for the user to check. Nothing is saved yet. */
export async function requestParse(text: string): Promise<ParsedCapture> {
  const { data } = await api.post<CaptureParseResponse>("/capture/parse", {
    text,
    // English weekday so the model can resolve "on Friday"
    clientDate: format(new Date(), "EEEE, yyyy-MM-dd HH:mm", { locale: enUS }),
    language: currentLanguage(),
  });
  return { ask: data.ask, items: data.items.map((item) => ({ ...item, key: crypto.randomUUID() })) };
}

export function useParseCapture() {
  return useMutation({ mutationFn: requestParse });
}

/** Saves the checked items (no AI). Returns one action per item, in the assistant's ToolAction shape. */
export function useCommitCapture() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (items: CaptureItem[]) => {
      const { data } = await api.post<{ actions: ToolAction[] }>("/capture/commit", {
        items: items.map(toCommitItem),
        clientDate: format(new Date(), "yyyy-MM-dd"),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        language: currentLanguage(),
      });
      return data.actions;
    },
    onSuccess: (actions) => {
      const touched = new Set(actions.flatMap((a) => TOOL_ACTIONS[a.name]?.queries ?? []));
      touched.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      // tags created for "Read later" / "Meal"
      if (actions.some((a) => a.name === "create_task")) queryClient.invalidateQueries({ queryKey: ["task-tags"] });
    },
  });
}
