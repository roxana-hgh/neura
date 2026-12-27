import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Run } from "@/features/assistant/lib/agentState";

/** A request that never got an answer from the server; kept so the user can send it again. */
export interface FailedRun {
  run: Run;
  message: string;
}

interface AssistantStoreState {
  /** Owner of the state below, so a different account never sees it */
  userId: string | null;
  /** The open conversation; null = a new one */
  conversationId: string | null;
  /** Unsent text, kept while moving around the app */
  draft: string;
  /** The context panel beside the conversation (wide screens) */
  contextOpen: boolean;
  /** The answer whose sources the panel shows; null = the latest */
  focusedMessageId: string | null;
  /** Task opened from an answer, shown in its own dialog */
  openTaskId: string | null;
  run: Run | null;
  failed: FailedRun | null;
  openConversation: (id: string | null) => void;
  setDraft: (draft: string) => void;
  setContextOpen: (open: boolean) => void;
  focusMessage: (id: string | null) => void;
  openTask: (id: string | null) => void;
  resetFor: (userId: string | null) => void;
}

/** UI state of the assistant. Conversations themselves are server data (`useConversation`). */
export const useAssistantStore = create<AssistantStoreState>()(
  persist(
    (set) => ({
      userId: null,
      conversationId: null,
      draft: "",
      contextOpen: true,
      focusedMessageId: null,
      openTaskId: null,
      run: null,
      failed: null,
      openConversation: (conversationId) => set({ conversationId, focusedMessageId: null, failed: null }),
      setDraft: (draft) => set({ draft }),
      setContextOpen: (contextOpen) => set({ contextOpen }),
      focusMessage: (focusedMessageId) => set({ focusedMessageId }),
      openTask: (openTaskId) => set({ openTaskId }),
      resetFor: (userId) => set({ userId, conversationId: null, draft: "", focusedMessageId: null, openTaskId: null, run: null, failed: null }),
    }),
    {
      name: "neura-assistant",
      storage: createJSONStorage(() => sessionStorage),
      // a run lives on the server; after a reload its answer comes with the conversation
      partialize: ({ userId, conversationId, draft, contextOpen }) => ({ userId, conversationId, draft, contextOpen }),
    },
  ),
);
