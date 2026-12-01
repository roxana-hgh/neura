import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { ArrowDown, ArrowUp, SquarePen, X } from "lucide-react";
import { useAssistant, type MentionRef } from "@/features/assistant/hooks/useAssistant";
import { QuickActions } from "@/features/assistant/components/QuickActions";
import { ChatMessage } from "@/features/assistant/components/ChatMessage";
import { TypingIndicator } from "@/features/assistant/components/TypingIndicator";
import { MentionPicker } from "@/features/assistant/components/MentionPicker";
import {
  filterMentionItems,
  MENTION_STYLES,
  type MentionItem,
} from "@/features/assistant/lib/mentionItems";
import { Button } from "@/components/ui/button";
import AlertDialog from "@/components/shared/AlertDialog";
import { cn } from "@/lib/utils";
import { useSession } from "@/lib/auth-client";
import { useTasks } from "@/features/tasks/hooks/useTasks";
import { useHabits } from "@/features/habits/hooks/useHabits";
import type { Habit } from "@/features/habits/types/habit";
import { useGoals } from "@/features/goals/hooks/useGoals";
import { useNotes } from "@/features/notes/hooks/useNotes";
import { useReminders } from "@/features/reminders/hooks/useReminders";
import { useBrainstorms } from "@/features/brainstorms/hooks/useBrainstorms";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n/i18n";

const CONTEXT_OPTIONS: Partial<Record<MentionItem["type"], (title: string) => string[]>> = {
  task: (title) => [i18n.t("assistant.suggest.taskDone", { title }), i18n.t("assistant.suggest.taskTomorrow", { title }), i18n.t("assistant.suggest.taskBreak", { title })],
  habit: (title) => [i18n.t("assistant.suggest.habitDone", { title }), i18n.t("assistant.suggest.habitStreak", { title })],
  goal: (title) => [i18n.t("assistant.suggest.goalHow", { title }), i18n.t("assistant.suggest.goalNext", { title }), i18n.t("assistant.suggest.goalBreak", { title })],
  note: (title) => [i18n.t("assistant.suggest.noteSummarize", { title }), i18n.t("assistant.suggest.noteActions", { title }), i18n.t("assistant.suggest.noteTake", { title })],
  reminder: (title) => [i18n.t("assistant.suggest.reminderDone", { title }), i18n.t("assistant.suggest.reminderSnooze", { title })],
  brainstorm: (title) => [i18n.t("assistant.suggest.ideaThink", { title }), i18n.t("assistant.suggest.ideaSharpen", { title }), i18n.t("assistant.suggest.ideaTask", { title })],
};

export default function AssistantPage() {
  const { t } = useTranslation();
  const { messages, sendMessage, sendQuickAction, retry, clearChat, isPending } = useAssistant();
  const { data: session } = useSession();

  const [input, setInput] = useState("");
  const [caret, setCaret] = useState(0);
  const [mentions, setMentions] = useState<MentionItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuDismissed, setMenuDismissed] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [atBottom, setAtBottom] = useState(true);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: tasksData } = useTasks();
  const { data: habitsData } = useHabits("all",
    new Date());
  const { data: goalsData } = useGoals();
  const { notes } = useNotes();
  const { data: remindersData } = useReminders("upcoming");
  const { data: brainstormsData } = useBrainstorms("inbox");

  const mentionItems = useMemo<MentionItem[]>(() => {
    const tasks = tasksData ?? [];
    const habits: Habit[] = habitsData?.habits ?? [];

    const taskItems: MentionItem[] = [...tasks]
      .sort((a, b) => Number(a.completed) - Number(b.completed)) // open tasks first
      .map((t) => ({
        id: String(t.id),
        title: t.title,
        type: "task" as const,
        meta: t.completed
          ? "done"
          : [t.priority, t.due_date && format(new Date(t.due_date), "MMM d")]
            .filter(Boolean)
            .join(" · "),
      }));

    const habitItems: MentionItem[] = habits
      .filter((h) => !h.isArchived)
      .map((h) => ({ id: h.id, title: h.title, type: "habit" as const, meta: "habit" }));

    const goalItems: MentionItem[] = (goalsData ?? []).map((g) => ({
      id: g.id, title: g.title, type: "goal" as const, meta: `${g.progress}%`,
    }));
    const noteItems: MentionItem[] = notes.map((n) => ({
      id: String(n.id), title: n.title, type: "note" as const, meta: "note",
    }));
    const reminderItems: MentionItem[] = (remindersData ?? []).map((r) => ({
      id: r.id, title: r.title, type: "reminder" as const, meta: format(new Date(r.nextAt), "MMM d, HH:mm"),
    }));
    const brainstormItems: MentionItem[] = (brainstormsData ?? []).map((b) => ({
      id: b.id, title: b.content.split("\n")[0].slice(0, 80), type: "brainstorm" as const, meta: "idea",
    }));

    return [...taskItems, ...habitItems, ...goalItems, ...noteItems, ...reminderItems, ...brainstormItems];
  }, [tasksData, habitsData, goalsData, notes, remindersData, brainstormsData]);

  // "/" trigger: a slash at the start or after whitespace, up to the caret
  const trigger = useMemo(() => {
    const before = input.slice(0, caret);
    const m = /(?:^|\s)\/([^\n/]{0,40})$/.exec(before);
    return m ? { query: m[1], start: before.length - m[1].length - 1 } : null;
  }, [input, caret]);

  const filtered = useMemo(
    () => (trigger ? filterMentionItems(mentionItems, trigger.query) : []),
    [trigger, mentionItems]
  );
  const menuOpen = !!trigger && !menuDismissed && filtered.length > 0;
  const safeIndex = Math.min(activeIndex, Math.max(filtered.length - 1, 0));

  // Mentions that are still present in the text
  const activeMentions = mentions.filter((m) => input.includes(`"${m.title}"`));

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior });
  };

  // Jump to the end when the page opens with a restored conversation
  useEffect(() => {
    scrollToBottom("instant");
  }, []);

  // Follow new messages unless the user scrolled up to read; their own messages always scroll
  const lastRole = messages[messages.length - 1]?.role;
  useEffect(() => {
    if (atBottom || lastRole === "user") scrollToBottom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, isPending]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
  };

  // Focus the composer on desktop; on phones it would pop the keyboard over the suggestions
  useEffect(() => {
    if (window.matchMedia("(min-width: 768px)").matches) textareaRef.current?.focus();
  }, []);

  // auto-grow textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input]);

  const focusAt = (pos: number) => {
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  const resetComposer = () => {
    setInput("");
    setCaret(0);
    setMentions([]);
    setMenuDismissed(false);
  };

  const removeMention = (item: MentionItem) => {
    setInput((prev) => prev.replace(`"${item.title}" `, "").replace(`"${item.title}"`, ""));
    setMentions((prev) => prev.filter((m) => m.id !== item.id));
    textareaRef.current?.focus();
  };

  const handleNewChat = () => {
    clearChat();
    resetComposer();
    textareaRef.current?.focus();
  };

  const handleSend = () => {
    if (!input.trim() || isPending) return;
    const references: MentionRef[] = activeMentions.map(({ id, title, type }) => ({ id, title, type }));
    sendMessage(input, "custom", references.length ? references : undefined);
    resetComposer();
  };

  const insertMention = (item: MentionItem) => {
    if (!trigger) return;
    const label = `"${item.title}" `;
    const next = input.slice(0, trigger.start) + label + input.slice(caret);
    const pos = trigger.start + label.length;
    setInput(next);
    setCaret(pos);
    setMentions((prev) => (prev.some((m) => m.id === item.id) ? prev : [...prev, item]));
    focusAt(pos);
  };

  // The "/" button does what typing it does, for phones where it's buried in the keyboard
  const openPicker = () => {
    if (trigger) return focusAt(caret);
    const before = input.slice(0, caret);
    const slash = !before || /\s$/.test(before) ? "/" : " /";
    const pos = caret + slash.length;
    setInput(before + slash + input.slice(caret));
    setCaret(pos);
    setMenuDismissed(false);
    setActiveIndex(0);
    focusAt(pos);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (menuOpen) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((safeIndex + 1) % filtered.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((safeIndex - 1 + filtered.length) % filtered.length);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        insertMention(filtered[safeIndex]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setMenuDismissed(true);
        return;
      }
    }
    // isComposing: don't send while an IME is still composing a word
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  // Compose actions prefill the input; a trailing "/" opens the picker right away
  const handleCompose = (draft: string) => {
    setInput(draft);
    setCaret(draft.length);
    setMenuDismissed(false);
    setActiveIndex(0);
    focusAt(draft.length);
  };

  // Contextual chips for the single referenced item
  const contextChips = useMemo(() => {
    if (activeMentions.length !== 1) return null;
    const m = activeMentions[0];
    const ref: MentionRef = { id: m.id, title: m.title, type: m.type };
    return { ref, options: CONTEXT_OPTIONS[m.type]?.(m.title) ?? [] };
  }, [activeMentions]);

  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? "dashboard.greeting.morning" : hour < 18 ? "dashboard.greeting.afternoon" : "dashboard.greeting.evening");
  const firstName = session?.user?.name?.split(" ")[0];

  const hasMessages = messages.length > 0;
  const canSend = !!input.trim() && !isPending;
  // Suggestions step aside while typing, unless they're about the mentioned item
  const showChips = !!contextChips || !input.trim();

  return (
    <div className="mx-auto flex h-[calc(100dvh-4.25rem-var(--dock-space,1.25rem))] w-full max-w-3xl flex-col">
      {/* Top bar */}
      {hasMessages && (
        <div className="flex items-center justify-between gap-2 px-1 sm:px-4">
          <p className="truncate text-sm font-medium text-muted-foreground">{t("assistant.title")}</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setConfirmClear(true)}
            disabled={isPending}
            className="shrink-0 gap-1.5 rounded-full text-muted-foreground hover:text-foreground"
          >
            <SquarePen className="h-4 w-4" />
            <span className="hidden sm:inline">{t("assistant.page.newChat")}</span>
          </Button>
        </div>
      )}

      {/* Messages: this is the only scroll container */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className={cn(
            "no-scrollbar h-full overflow-y-auto px-1 pb-8 pt-6 sm:px-4",
            // Messages dissolve into the edges instead of being cut off
            hasMessages && "[mask-image:linear-gradient(to_bottom,transparent,black_1.5rem,black_calc(100%-2rem),transparent)]"
          )}
        >
          {!hasMessages ? (
            <div className="flex min-h-full flex-col items-center justify-center gap-8 text-center animate-in fade-in slide-in-from-bottom-2 duration-500">
              <div className="space-y-2">
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-medium tracking-tight text-foreground ">
                  {firstName ? t("dashboard.greeting.withName", { greeting, name: firstName }) : greeting}
                </h1>
                <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground">
                  {t("assistant.page.intro")}
                </p>
              </div>
              <QuickActions onAsk={sendQuickAction} onCompose={handleCompose} disabled={isPending} />
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  onRetry={retry}
                  retryDisabled={isPending}
                />
              ))}
              {isPending && <TypingIndicator />}
            </div>
          )}
        </div>

        {!atBottom && hasMessages && (
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label={t("assistant.page.scrollLatest")}
            onClick={() => scrollToBottom()}
            className="absolute bottom-2 left-1/2 h-8 w-8 -translate-x-1/2 rounded-full border shadow-md animate-in fade-in zoom-in-95"
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Composer */}
      <div className="px-1 pb-1 sm:px-4">
        {hasMessages && (
          <div
            inert={!showChips}
            className={cn(
              "grid transition-[grid-template-rows,opacity] duration-200",
              showChips ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
            )}
          >
            <div className="min-h-0 overflow-hidden">
              <div className="pb-2 pt-1">
                {contextChips ? (
                  <div className="flex flex-wrap gap-1.5 animate-in fade-in duration-200">
                    {contextChips.options.map((text) => (
                      <Button
                        key={text}
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isPending}
                        onClick={() => {
                          sendMessage(text, "custom", [contextChips.ref]);
                          resetComposer();
                        }}
                        className="h-8 rounded-full bg-muted/60 px-3 text-xs font-normal text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      >
                        {text.replace(`"${contextChips.ref.title}"`, "it")}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <QuickActions variant="chips" onAsk={sendQuickAction} onCompose={handleCompose} disabled={isPending} />
                )}
              </div>
            </div>
          </div>
        )}

        <div className="relative">
          {menuOpen && (
            <MentionPicker
              items={filtered}
              activeIndex={safeIndex}
              onSelect={insertMention}
              onHover={setActiveIndex}
            />
          )}

          <div className="rounded-[1.625rem] border bg-card p-1.5 shadow-lg shadow-black/5 transition-[border-color,box-shadow] focus-within:border-foreground/20 focus-within:shadow-xl focus-within:shadow-black/10">
            {activeMentions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 px-2.5 pt-1.5">
                {activeMentions.map((m) => {
                  const { icon: Icon, className } = MENTION_STYLES[m.type];
                  return (
                    <span
                      key={`${m.type}-${m.id}`}
                      className="inline-flex max-w-56 items-center gap-1 rounded-full bg-muted py-0.5 ps-2 pe-1 text-xs"
                    >
                      <Icon className={cn("h-3 w-3 shrink-0", className)} />
                      <span dir="auto" className="truncate">{m.title}</span>
                      <button
                        type="button"
                        aria-label={t("assistant.page.remove", { title: m.title })}
                        onClick={() => removeMention(m)}
                        className="rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            <div className="flex items-end gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("assistant.mention")}
                title={t("assistant.mention")}
                // mousedown + preventDefault keeps focus in the textarea, so the keyboard stays up
                onMouseDown={(e) => e.preventDefault()}
                onClick={openPicker}
                className="h-9 w-9 shrink-0 rounded-full font-mono text-base font-normal text-muted-foreground"
              >
                /
              </Button>
              <textarea
                ref={textareaRef}
                dir="auto"
                value={input}
                rows={1}
                aria-label={t("assistant.page.messageLabel")}
                placeholder={hasMessages ? t("assistant.page.reply") : t("assistant.page.ask")}
                onChange={(e) => {
                  setInput(e.target.value);
                  setCaret(e.target.selectionStart);
                  setMenuDismissed(false);
                  setActiveIndex(0);
                }}
                onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
                onKeyDown={handleKeyDown}
                className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-base leading-6 outline-none placeholder:text-muted-foreground sm:text-[15px]"
              />
              <Button
                type="button"
                size="icon"
                aria-label={t("assistant.page.send")}
                className="h-9 w-9 shrink-0 rounded-full disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
                onClick={handleSend}
                disabled={!canSend}
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

      </div>

      <AlertDialog
        open={confirmClear}
        setOpen={setConfirmClear}
        title={t("assistant.page.newChatTitle")}
        description={t("assistant.page.newChatBody")}
        acceptButtonText={t("assistant.page.newChat")}
        onConfirm={handleNewChat}
      />
    </div>
  );
}
