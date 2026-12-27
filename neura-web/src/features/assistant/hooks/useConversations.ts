import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import i18n from "@/i18n/i18n";
import { useAssistantStore } from "@/features/assistant/stores/assistantStore";
import type {
  CaptureState, ChatMessage, Conversation, ConversationSummary, Proposal,
} from "@/features/assistant/types/agent";

export const conversationKey = (id: string | null) => ["assistant", "conversation", id];
const LIST_KEY = ["assistant", "conversations"];

/** A question younger than this without an answer is probably still being answered (e.g. after a reload). */
const ANSWER_WAIT_MS = 2 * 60_000;
const POLL_MS = 3000;

export const awaitsAnswer = (last: ChatMessage | undefined, checkedAt: number) =>
  last?.role === "user" && checkedAt - new Date(last.createdAt).getTime() < ANSWER_WAIT_MS;

export const fetchConversation = async (id: string) => (await api.get<Conversation>(`/assistant/conversations/${id}`)).data;

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: conversationKey(id),
    queryFn: () => fetchConversation(id!),
    enabled: !!id,
    retry: (count, error) => (error as { response?: { status?: number } }).response?.status !== 404 && count < 2,
    refetchInterval: ({ state }) => {
      const run = useAssistantStore.getState().run;
      return run?.conversationId !== id && awaitsAnswer(state.data?.messages.at(-1), state.dataUpdatedAt) ? POLL_MS : false;
    },
  });
}

export function useConversationList(search: string, enabled: boolean) {
  return useQuery({
    queryKey: [...LIST_KEY, search],
    queryFn: async () => (await api.get<ConversationSummary[]>("/assistant/conversations", { params: search ? { q: search } : {} })).data,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export const refreshConversationList = (client: QueryClient) => client.invalidateQueries({ queryKey: LIST_KEY });

/** Writes into a cached conversation; does nothing when it isn't loaded. */
export function patchConversation(client: QueryClient, id: string, patch: (c: Conversation) => Conversation) {
  client.setQueryData<Conversation>(conversationKey(id), (c) => c && patch(c));
}

export const withMessage = (c: Conversation, message: ChatMessage): Conversation => ({
  ...c,
  messages: c.messages.some((m) => m.id === message.id)
    ? c.messages.map((m) => (m.id === message.id ? message : m))
    : [...c.messages, message],
});

export const withProposal = (c: Conversation, proposal: Proposal): Conversation => ({
  ...c,
  proposals: c.proposals.some((p) => p.id === proposal.id)
    ? c.proposals.map((p) => (p.id === proposal.id ? proposal : p))
    : [...c.proposals, proposal],
});

export function useDeleteConversation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/assistant/conversations/${id}`),
    onSuccess: (_, id) => {
      const { conversationId, openConversation } = useAssistantStore.getState();
      if (conversationId === id) openConversation(null);
      client.removeQueries({ queryKey: conversationKey(id) });
      refreshConversationList(client);
      toast.success(i18n.t("assistant.history.deleted"));
    },
    onError: () => toast.error(i18n.t("assistant.history.deleteFailed")),
  });
}

/** Records this conversation may not use; the server keeps them out of every later answer. */
export function useSetExcluded(conversationId: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => api.put(`/assistant/conversations/${conversationId}/excluded`, { ids }),
    onMutate: (ids) => {
      const before = client.getQueryData<Conversation>(conversationKey(conversationId));
      patchConversation(client, conversationId!, (c) => ({ ...c, excludedIds: ids }));
      return before?.excludedIds ?? [];
    },
    onError: (_, __, before) => {
      patchConversation(client, conversationId!, (c) => ({ ...c, excludedIds: before ?? [] }));
      toast.error(i18n.t("assistant.context.removeFailed"));
    },
  });
}

/** Capture cards in the chat: typing stays local, finished steps are stored. */
export function useCaptureState(conversationId: string | null) {
  const client = useQueryClient();
  return (messageId: string, patch: (capture: CaptureState) => CaptureState) => {
    if (!conversationId) return;
    const current = client.getQueryData<Conversation>(conversationKey(conversationId))?.messages.find((m) => m.id === messageId);
    if (!current?.capture) return;
    const capture = patch(current.capture);
    patchConversation(client, conversationId, (c) => withMessage(c, { ...current, capture }));
    const saved = capture.saved?.length !== current.capture.saved?.length;
    if (saved || capture.status !== current.capture.status) {
      api.put(`/assistant/messages/${messageId}/capture`, capture).catch(() => {
        client.invalidateQueries({ queryKey: conversationKey(conversationId) });
      });
    }
  };
}
