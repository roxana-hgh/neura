import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import { api } from "@/lib/api";
import i18n, { currentLanguage } from "@/i18n/i18n";
import { TOOL_ACTIONS } from "@/features/assistant/lib/toolActions";
import { toCommitItem } from "@/features/assistant/lib/captureKinds";
import { conversationKey, fetchConversation, refreshConversationList } from "@/features/assistant/hooks/useConversations";
import { useAssistantStore } from "@/features/assistant/stores/assistantStore";
import type { ToolAction } from "@/features/assistant/types/agent";
import type { CaptureItem, CaptureParseResponse } from "@/features/assistant/types/capture";

export interface ParsedCapture {
  ask: boolean;
  items: CaptureItem[];
}

/** The server's friendly message (busy, rate limit), else a generic one. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const captureErrorMessage = (error: any): string =>
  error?.response?.data?.message ?? i18n.t("assistant.capture.failed");

/** English weekday and time, so the model can resolve "on Friday" */
const captureClock = () => format(new Date(), "EEEE, yyyy-MM-dd HH:mm", { locale: enUS });

/** One small AI call: free text → typed items for the user to check. Nothing is saved yet. */
export async function requestParse(text: string): Promise<ParsedCapture> {
  const { data } = await api.post<CaptureParseResponse>("/capture/parse", {
    text,
    clientDate: captureClock(),
    language: currentLanguage(),
  });
  return { ask: data.ask, items: data.items.map((item) => ({ ...item, key: crypto.randomUUID() })) };
}

export function useParseCapture() {
  return useMutation({ mutationFn: requestParse });
}

/** Capture inside a conversation: the cards become a message in it. `ask` = it was a question after all. */
export function useCaptureInChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ text, conversationId }: { text: string; conversationId: string | null }) => {
      const { data } = await api.post<{ ask: true } | { ask: false; conversationId: string }>("/assistant/capture", {
        messageId: crypto.randomUUID(),
        conversationId: conversationId ?? undefined,
        text,
        clientDate: captureClock(),
        language: currentLanguage(),
      });
      if (!data.ask) {
        const id = data.conversationId;
        await queryClient.fetchQuery({ queryKey: conversationKey(id), queryFn: () => fetchConversation(id) });
      }
      return data;
    },
    onSuccess: (data, { conversationId }) => {
      if (data.ask) return;
      const { conversationId: open, openConversation } = useAssistantStore.getState();
      if (open === conversationId) openConversation(data.conversationId);
      refreshConversationList(queryClient);
    },
  });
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
