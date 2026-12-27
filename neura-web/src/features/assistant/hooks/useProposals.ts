import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import i18n from "@/i18n/i18n";
import { TOOL_ACTIONS } from "@/features/assistant/lib/toolActions";
import { conversationKey, patchConversation, withMessage, withProposal } from "@/features/assistant/hooks/useConversations";
import type { ChatMessage, FieldValue, Proposal } from "@/features/assistant/types/agent";

/** The user's day and zone, so dates mean the same on the server. */
export const clientClock = () => ({
  clientDate: format(new Date(), "yyyy-MM-dd"),
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
});

/** Refreshes every screen the given tools changed. */
export function refreshChanged(client: QueryClient, tools: string[]) {
  const keys = new Set(tools.flatMap((name) => TOOL_ACTIONS[name]?.queries ?? []));
  keys.forEach((key) => client.invalidateQueries({ queryKey: [key] }));
}

const messageOf = (error: unknown) =>
  (error as { response?: { data?: { error?: string } } }).response?.data?.error ?? i18n.t("assistant.preview.requestFailed");

/**
 * Decisions on a proposal. The server owns it: every answer is the whole proposal as it now is,
 * so the card always shows what really happened to each operation.
 */
export function useProposalActions(proposal: Proposal) {
  const client = useQueryClient();
  const url = `/assistant/proposals/${proposal.id}`;
  const store = (next: Proposal) => patchConversation(client, next.conversationId, (c) => withProposal(c, next));
  const onError = (error: unknown) => {
    toast.error(messageOf(error));
    client.invalidateQueries({ queryKey: conversationKey(proposal.conversationId) });
  };

  const approve = useMutation({
    mutationKey: ["assistant-approve", proposal.conversationId],
    mutationFn: async (ids?: string[]) => (await api.post<Proposal>(`${url}/approve`, { ids, ...clientClock() })).data,
    onSuccess: (next) => {
      store(next);
      refreshChanged(client, next.operations.filter((o) => o.status === "completed").map((o) => o.tool));
    },
    onError,
  });
  const reject = useMutation({
    mutationFn: async (ids?: string[]) => (await api.post<Proposal>(`${url}/reject`, { ids })).data,
    onSuccess: store,
    onError,
  });
  const edit = useMutation({
    mutationFn: async ({ opId, args }: { opId: string; args: Record<string, FieldValue> }) =>
      (await api.patch<Proposal>(`${url}/operations/${opId}`, { args, ...clientClock() })).data,
    onSuccess: store,
    onError,
  });
  const undo = useMutation({
    mutationFn: async (opId: string) => (await api.post<Proposal>(`${url}/operations/${opId}/undo`, clientClock())).data,
    onSuccess: (next, opId) => {
      store(next);
      refreshChanged(client, next.operations.filter((o) => o.id === opId).map((o) => o.tool));
      toast.success(i18n.t("assistant.undone"));
    },
    onError,
  });

  return { approve, reject, edit, undo, busy: approve.isPending || reject.isPending || edit.isPending || undo.isPending };
}

/** Takes back a change that was made directly. */
export function useUndoAction(conversationId: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ messageId, index }: { messageId: string; index: number }) =>
      (await api.post<ChatMessage>(`/assistant/messages/${messageId}/actions/${index}/undo`, clientClock())).data,
    onSuccess: (message, { index }) => {
      if (conversationId) patchConversation(client, conversationId, (c) => withMessage(c, message));
      refreshChanged(client, [message.actions?.[index]?.name ?? ""]);
      toast.success(i18n.t("assistant.undone"));
    },
    onError: (error) => toast.error(messageOf(error)),
  });
}
