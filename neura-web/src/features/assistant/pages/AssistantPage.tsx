import { useEffect, useRef, useState } from "react";
import { useIsMutating } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useLanguage } from "@/hooks/useLanguage";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { LiveActivity } from "@/features/assistant/components/ActivityTimeline";
import { NeuraMessage, NeuraRow, Problem, UserMessage } from "@/features/assistant/components/ChatMessage";
import { Composer } from "@/features/assistant/components/Composer";
import { ContextPanel } from "@/features/assistant/components/ContextPanel";
import { HistorySheet } from "@/features/assistant/components/HistorySheet";
import { ActionPreview } from "@/features/assistant/components/preview/ActionPreview";
import { WelcomePanel } from "@/features/assistant/components/WelcomePanel";
import { WorkspaceHeader } from "@/features/assistant/components/WorkspaceHeader";
import { useAssistant } from "@/features/assistant/hooks/useAssistant";
import { captureErrorMessage, useCaptureInChat } from "@/features/assistant/hooks/useCapture";
import { awaitsAnswer, useCaptureState, useConversation, useSetExcluded } from "@/features/assistant/hooks/useConversations";
import { useUndoAction } from "@/features/assistant/hooks/useProposals";
import { statusText } from "@/features/assistant/lib/activitySteps";
import { agentStateOf } from "@/features/assistant/lib/agentState";
import { SIGNAL_OF } from "@/features/assistant/lib/signal";
import { useAssistantStore } from "@/features/assistant/stores/assistantStore";
import type { ChatMessage } from "@/features/assistant/types/agent";
import TaskDetail from "@/features/tasks/components/TaskDetail";
import { useTask } from "@/features/tasks/hooks/useTasks";

/** From here the context panel sits beside the conversation; below, it slides over it */
const PANEL_BESIDE = "(min-width: 1280px)";

/** A message that is only on this screen so far */
const localMessage = (id: string, content: string): ChatMessage => ({ id, role: "user", content, createdAt: new Date().toISOString() });

export default function AssistantPage() {
  const { t } = useTranslation();
  const { isRtl } = useLanguage();
  const { run, sendMessage, retry, retryFailed, stop } = useAssistant();
  const { conversationId, contextOpen, focusedMessageId, openTaskId, failed, draft } = useAssistantStore();
  const { openConversation, setContextOpen, focusMessage, openTask, setDraft } = useAssistantStore();

  const query = useConversation(conversationId);
  const capture = useCaptureInChat();
  const updateCapture = useCaptureState(conversationId);
  const setExcluded = useSetExcluded(conversationId);
  const undoAction = useUndoAction(conversationId);
  const applying = useIsMutating({ mutationKey: ["assistant-approve", conversationId] }) > 0;

  const [historyOpen, setHistoryOpen] = useState(false);
  const [contextSheet, setContextSheet] = useState(false);
  const [composerFocused, setComposerFocused] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const conversation = conversationId ? query.data : undefined;
  const runHere = run?.conversationId === conversationId ? run : null;
  const failedHere = failed?.run.conversationId === conversationId ? failed : null;
  const capturing = capture.isPending && capture.variables.conversationId === conversationId ? capture.variables.text : null;

  // ── What the conversation shows: the stored messages, plus what's still on its way ──
  const stored = conversation?.messages ?? [];
  const pending = runHere ?? failedHere?.run;
  const pendingAt = pending ? stored.findIndex((m) => m.id === pending.messageId) : -1;
  // sending a message again replaces its earlier answer
  const messages = pending
    ? [...(pendingAt < 0 ? stored : stored.slice(0, pendingAt)), pendingAt < 0 ? localMessage(pending.messageId, pending.question) : stored[pendingAt]]
    : capturing ? [...stored, localMessage("capturing", capturing)] : stored;

  const last = messages.at(-1);
  const answered = !pending && !capturing;
  // after a reload the server may still be working on the last question
  const stillAnswering = answered && awaitsAnswer(last, query.dataUpdatedAt);
  const unanswered = answered && !stillAnswering && last?.role === "user";

  const proposals = conversation?.proposals ?? [];
  const lastProposal = proposals.find((p) => p.id === last?.proposalId);
  const state = stillAnswering || capturing
    ? "understanding"
    : failedHere || unanswered ? "failed" : agentStateOf({ run: runHere, applying, last, proposal: lastProposal });
  const listening = state === "idle" && composerFocused && !!draft.trim();
  const status = runHere?.stopping
    ? t("assistant.status.stopping")
    : capturing ? t("assistant.capture.sorting")
    : listening ? t("assistant.status.listening")
    : state === "cancelled" && lastProposal ? t("assistant.status.rejected")
    : statusText(state, runHere?.activities);

  const busy = !!run || capture.isPending || stillAnswering;
  const openDraft = lastProposal?.status === "draft";
  const loading = !!conversationId && query.isPending && !messages.length;
  const broken = !!conversationId && query.isError && !messages.length;
  const empty = !messages.length && !loading && !broken;

  // ── Context: the answer picked by the user, else the latest one ──
  const answers = messages.filter((m) => m.role === "assistant" && !m.capture);
  const focused = answers.find((m) => m.id === focusedMessageId) ?? answers.at(-1);
  const focusedQuestion = focused && messages.slice(0, messages.indexOf(focused)).filter((m) => m.role === "user").at(-1);
  const context = (
    <ContextPanel
      sources={focused && (focused.sources ?? [])}
      known={messages.flatMap((m) => m.sources ?? [])}
      excludedIds={conversation?.excludedIds ?? []}
      onExcludedChange={conversation && ((ids) => setExcluded.mutate(ids))}
      disabled={setExcluded.isPending}
    />
  );
  const contextHeading = (
    <>
      {t("assistant.context.title")}
      {focusedQuestion && <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground"><span dir="auto">{focusedQuestion.content}</span></span>}
    </>
  );

  // ── Actions ──
  const focusComposer = () => textareaRef.current?.focus();

  const compose = (text: string) => {
    setDraft(text);
    requestAnimationFrame(() => {
      focusComposer();
      textareaRef.current?.setSelectionRange(text.length, text.length);
    });
  };

  const captureText = (text: string) => {
    if (busy) return false;
    capture.mutate({ text, conversationId }, {
      onSuccess: (result) => {
        if (result.ask) sendMessage(text);
      },
      onError: (error) => {
        toast.error(captureErrorMessage(error));
        if (!useAssistantStore.getState().draft) setDraft(text);
      },
    });
    return true;
  };

  const showConversation = (id: string | null) => {
    openConversation(id);
    setAtBottom(true);
  };

  const beside = () => window.matchMedia(PANEL_BESIDE).matches;
  const showSources = (id: string) => {
    focusMessage(id);
    if (beside()) setContextOpen(true);
    else setContextSheet(true);
  };

  const questionBefore = (index: number) => messages.slice(0, index).filter((m) => m.role === "user").at(-1);
  const scrollToBottom = (behavior: ScrollBehavior = "smooth") =>
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior });

  // ── Scrolling: start at the end, then follow unless the user scrolled up to read ──
  useEffect(() => {
    if (!empty) scrollToBottom("instant");
  }, [conversationId, loading, empty]);

  const activityCount = runHere?.activities.length ?? 0;
  useEffect(() => {
    if (last && (atBottom || last.role === "user")) scrollToBottom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, last?.id, activityCount, state]);

  return (
    <div className="flex h-[calc(100dvh-4.25rem-var(--dock-space,1.25rem))] w-full gap-6">
      <div className="flex min-w-0 flex-1 flex-col">
        <WorkspaceHeader
          title={conversation?.title ?? t("assistant.title")}
          signal={listening ? "listening" : SIGNAL_OF[state]}
          status={status}
          contextOpen={contextOpen}
          canStartNew={!empty}
          onNew={() => {
            showConversation(null);
            focusComposer();
          }}
          onHistory={() => setHistoryOpen(true)}
          onToggleContext={() => (beside() ? setContextOpen(!contextOpen) : setContextSheet(true))}
        />

        {/* Messages: the only part that scrolls */}
        <div className="relative min-h-0 flex-1">
          <div
            ref={scrollRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
            }}
            className="h-full overflow-y-auto overflow-x-hidden"
          >
            <div className={cn("mx-auto w-full max-w-3xl px-1 sm:px-4", empty ? "h-full" : "space-y-5 pt-6 pb-8")}>
              {loading && (
                <div className="space-y-6">
                  <div className="ms-auto h-11 w-1/2 animate-pulse rounded-3xl bg-muted motion-reduce:animate-none" />
                  <div className="h-24 w-4/5 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />
                </div>
              )}
              {broken && (
                <NeuraRow signal="attention">
                  <Problem text={t("assistant.page.loadFailed")} onRetry={() => query.refetch()} />
                </NeuraRow>
              )}
              {empty && <WelcomePanel onAsk={sendMessage} onCompose={compose} disabled={busy} />}

              {messages.map((message, i) => {
                if (message.role === "user") return <UserMessage key={message.id} message={message} />;
                const proposal = proposals.find((p) => p.id === message.proposalId);
                const revisedLater = !!proposal && messages.slice(i + 1).some((m) => m.proposalId === proposal.id);
                const question = questionBefore(i);
                return (
                  <NeuraMessage
                    key={message.id}
                    message={message}
                    preview={proposal && !revisedLater && (
                      <ActionPreview proposal={proposal} locked={busy} onRevise={focusComposer} />
                    )}
                    previewMoved={revisedLater}
                    onRetry={i === messages.length - 1 && question ? () => retry(question) : undefined}
                    onUndo={(index) => undoAction.mutate({ messageId: message.id, index })}
                    busy={busy}
                    undoing={undoAction.isPending}
                    onShowSources={() => showSources(message.id)}
                    onCaptureChange={(patch) => updateCapture(message.id, patch)}
                    onAskInstead={() => {
                      if (!question || !sendMessage(question.content)) return;
                      updateCapture(message.id, (c) => ({ ...c, status: "cancelled" }));
                    }}
                  />
                );
              })}

              {runHere && <LiveActivity phase={runHere.phase} activities={runHere.activities} stopping={runHere.stopping} />}
              {stillAnswering && <LiveActivity phase="understanding" activities={[]} />}
              {capturing && (
                <NeuraRow signal="understanding">
                  <p className="text-[15px] leading-7"><span className="text-shimmer">{t("assistant.capture.sorting")}</span></p>
                </NeuraRow>
              )}
              {failedHere && (
                <NeuraRow signal="attention"><Problem text={failedHere.message} onRetry={retryFailed} disabled={busy} /></NeuraRow>
              )}
              {unanswered && last && (
                <NeuraRow signal="attention"><Problem text={t("assistant.reply.unanswered")} onRetry={() => retry(last)} disabled={busy} /></NeuraRow>
              )}
            </div>
          </div>

          {!atBottom && !empty && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t("assistant.page.scrollLatest")}
              title={t("assistant.page.scrollLatest")}
              onClick={() => scrollToBottom()}
              className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-popover shadow-md dark:bg-popover"
            >
              <ArrowDown />
            </Button>
          )}
        </div>

        <div className="mx-auto w-full max-w-3xl px-1 pt-1 sm:px-4">
          <Composer
            textareaRef={textareaRef}
            busy={busy}
            onStop={runHere ? stop : undefined}
            stopping={runHere?.stopping}
            placeholder={openDraft ? t("assistant.preview.revisePlaceholder") : t("assistant.page.ask")}
            hint={run && !runHere ? t("assistant.page.busyElsewhere") : empty ? t("assistant.page.hint") : undefined}
            onAsk={sendMessage}
            onCapture={captureText}
            onFocusChange={setComposerFocused}
          />
        </div>
      </div>

      {contextOpen && (
        <aside aria-label={t("assistant.context.title")} className="hidden w-72 shrink-0 flex-col border-s border-border/70 ps-4 xl:flex">
          <h2 className="px-2 pt-1 pb-4 text-sm font-semibold">{contextHeading}</h2>
          <div className="min-h-0 flex-1 overflow-y-auto pb-4">{context}</div>
        </aside>
      )}

      <Sheet open={contextSheet} onOpenChange={setContextSheet}>
        <SheetContent side={isRtl ? "left" : "right"} className="w-[88%] gap-0 sm:max-w-sm">
          <SheetHeader className="pb-3">
            <SheetTitle className="pe-8 text-sm">{contextHeading}</SheetTitle>
            <SheetDescription className="sr-only">{t("assistant.context.emptyBody")}</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-6">{context}</div>
        </SheetContent>
      </Sheet>

      <HistorySheet open={historyOpen} onOpenChange={setHistoryOpen} activeId={conversationId} onSelect={showConversation} />
      {openTaskId && <OpenedTask id={openTaskId} onClose={() => openTask(null)} />}
    </div>
  );
}

/** A task opened from an answer, fetched fresh. */
function OpenedTask({ id, onClose }: { id: string; onClose: () => void }) {
  const { t } = useTranslation();
  const { data: task, isError } = useTask(id);
  useEffect(() => {
    if (!isError) return;
    toast.error(t("assistant.context.openFailed"));
    onClose();
  }, [isError, onClose, t]);
  return task ? <TaskDetail task={task} open onOpenChange={(open) => !open && onClose()} /> : null;
}
