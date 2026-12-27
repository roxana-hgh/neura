import { useCallback, useEffect } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import i18n, { currentLanguage } from "@/i18n/i18n";
import { useAssistantStore } from "@/features/assistant/stores/assistantStore";
import { reduceRun, type Run } from "@/features/assistant/lib/agentState";
import type { AssistantMode } from "@/features/assistant/lib/modes";
import { RunRefusedError, streamRun } from "@/features/assistant/lib/runStream";
import {
  conversationKey, patchConversation, refreshConversationList, withMessage, withProposal,
} from "@/features/assistant/hooks/useConversations";
import { clientClock, refreshChanged } from "@/features/assistant/hooks/useProposals";
import type { ChatMessage, Conversation, MentionRef, RunEvent } from "@/features/assistant/types/agent";

const store = useAssistantStore;

/** Files a finished turn under its own conversation, which may no longer be the open one. */
function storeAnswer(client: QueryClient, run: Run, title: string, event: Extract<RunEvent, { type: "done" | "error" }>) {
  const { message } = event;
  if (!run.conversationId || !message) return;
  const question: ChatMessage = {
    id: run.messageId, role: "user", content: run.question, createdAt: new Date().toISOString(), mode: run.mode, references: run.references,
  };
  client.setQueryData<Conversation>(conversationKey(run.conversationId), (cached) => {
    let c = cached ?? { id: run.conversationId!, title, updatedAt: message.createdAt, excludedIds: [], messages: [], proposals: [] };
    if (!c.messages.some((m) => m.id === question.id)) c = withMessage(c, question);
    // a retry replaces the failed answer
    const at = c.messages.findIndex((m) => m.id === question.id);
    c = withMessage({ ...c, messages: c.messages.slice(0, at + 1) }, message);
    return event.type === "done" && event.proposal ? withProposal(c, event.proposal) : c;
  });
  // the server's copy settles any request that was in flight meanwhile
  client.invalidateQueries({ queryKey: conversationKey(run.conversationId) });
  refreshChanged(client, (message.actions ?? []).filter((a) => !a.result?.error).map((a) => a.name));
}

/** Runs one request to its end. Lives outside React: it carries on when the user leaves the page. */
async function execute(client: QueryClient, start: Run) {
  let run = start;
  let title = start.question;
  let finished = false;
  // the active conversation only follows a run it started
  const isMine = () => store.getState().run?.runId === start.runId;
  const end = () => isMine() && store.setState({ run: null });

  try {
    await streamRun(
      {
        runId: run.runId, messageId: run.messageId, conversationId: run.conversationId ?? undefined,
        mode: run.mode, question: run.question, references: run.references, language: currentLanguage(), ...clientClock(),
      },
      (event) => {
        if (event.type === "title") {
          patchConversation(client, event.id, (c) => ({ ...c, title: event.title }));
          return;
        }
        if (event.type === "done" || event.type === "error") {
          finished = true;
          storeAnswer(client, run, title, event);
          end();
          return;
        }
        run = reduceRun({ ...run, stopping: store.getState().run?.stopping }, event);
        if (event.type === "start") title = event.conversation.title;
        if (!isMine()) return;
        const opensNew = event.type === "start" && !start.conversationId && store.getState().conversationId === null;
        store.setState({ run, ...(opensNew && { conversationId: run.conversationId }) });
      },
    );
    if (!finished) throw new Error("The connection closed early");
  } catch (error) {
    if (finished) return; // only the title was lost
    if (run.conversationId && !(error instanceof RunRefusedError)) {
      // the server finishes on its own; `useConversation` picks the answer up
      await client.invalidateQueries({ queryKey: conversationKey(run.conversationId) });
      end();
    } else if (isMine()) {
      store.setState({
        run: null,
        failed: { run: start, message: error instanceof RunRefusedError ? error.message : i18n.t("assistant.unreachable") },
      });
    }
  } finally {
    refreshConversationList(client);
  }
}

/** Sending, stopping and retrying requests. One request runs at a time. */
export function useAssistant() {
  const client = useQueryClient();
  const run = useAssistantStore((s) => s.run);
  const ownerId = useAssistantStore((s) => s.userId);
  const resetFor = useAssistantStore((s) => s.resetFor);
  const { data: session } = useSession();

  // The open conversation and unsent text belong to one account
  const userId = session?.user?.id;
  useEffect(() => {
    if (userId && ownerId !== userId) resetFor(userId);
  }, [userId, ownerId, resetFor]);

  const start = useCallback((next: Pick<Run, "messageId" | "conversationId" | "question" | "mode" | "references">) => {
    if (store.getState().run) return false;
    const created: Run = { ...next, runId: crypto.randomUUID(), phase: "understanding", activities: [] };
    store.setState({ run: created, failed: null, focusedMessageId: null });
    void execute(client, created);
    return true;
  }, [client]);

  /** Sends to the open conversation, or starts one. False when another request is still running. */
  const sendMessage = useCallback(
    (text: string, mode: AssistantMode = "custom", references?: MentionRef[]) => {
      const question = text.trim();
      if (!question) return false;
      return start({ messageId: crypto.randomUUID(), conversationId: store.getState().conversationId, question, mode, references });
    },
    [start],
  );

  /** Sends the same message again; the server replaces its failed answer. */
  const retry = useCallback(
    (question: ChatMessage) =>
      start({
        messageId: question.id, conversationId: store.getState().conversationId, question: question.content,
        mode: (question.mode ?? "custom") as AssistantMode, references: question.references,
      }),
    [start],
  );

  /** Same message id, so nothing is asked twice if the first attempt did arrive. */
  const retryFailed = useCallback(() => {
    const failed = store.getState().failed;
    if (failed) start(failed.run);
  }, [start]);

  /** Asks the server to stop; the run ends with its own "cancelled" answer. */
  const stop = useCallback(async () => {
    const current = store.getState().run;
    if (!current || current.stopping) return;
    store.setState({ run: { ...current, stopping: true } });
    try {
      await api.post(`/assistant/runs/${current.runId}/cancel`);
    } catch {
      const now = store.getState().run;
      if (now?.runId === current.runId) store.setState({ run: { ...now, stopping: false } });
    }
  }, []);

  return { run, isPending: !!run, sendMessage, retry, retryFailed, stop };
}
