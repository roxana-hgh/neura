import { useEffect, useMemo, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUp, Inbox, MessageSquare, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import i18n from "@/i18n/i18n";
import { MentionPicker } from "@/features/assistant/components/MentionPicker";
import { ShortcutsMenu } from "@/features/assistant/components/ShortcutsMenu";
import { useMentionItems } from "@/features/assistant/hooks/useMentionItems";
import type { AssistantMode } from "@/features/assistant/lib/modes";
import { filterMentionItems, MENTION_STYLES, type MentionItem } from "@/features/assistant/lib/mentionItems";
import { useAssistantStore } from "@/features/assistant/stores/assistantStore";
import type { MentionRef } from "@/features/assistant/types/agent";

/** What can be asked about the one item mentioned */
const CONTEXT_OPTIONS: Partial<Record<MentionItem["type"], (title: string) => string[]>> = {
  task: (title) => [i18n.t("assistant.suggest.taskDone", { title }), i18n.t("assistant.suggest.taskTomorrow", { title }), i18n.t("assistant.suggest.taskBreak", { title })],
  habit: (title) => [i18n.t("assistant.suggest.habitDone", { title }), i18n.t("assistant.suggest.habitStreak", { title })],
  goal: (title) => [i18n.t("assistant.suggest.goalHow", { title }), i18n.t("assistant.suggest.goalNext", { title }), i18n.t("assistant.suggest.goalBreak", { title })],
  note: (title) => [i18n.t("assistant.suggest.noteSummarize", { title }), i18n.t("assistant.suggest.noteActions", { title }), i18n.t("assistant.suggest.noteTake", { title })],
  reminder: (title) => [i18n.t("assistant.suggest.reminderDone", { title }), i18n.t("assistant.suggest.reminderSnooze", { title })],
  brainstorm: (title) => [i18n.t("assistant.suggest.ideaThink", { title }), i18n.t("assistant.suggest.ideaSharpen", { title }), i18n.t("assistant.suggest.ideaTask", { title })],
};

const MAX_TEXT = 4000;
const toRef = ({ id, title, type }: MentionItem): MentionRef => ({ id, title, type });

interface ComposerProps {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  /** Something is being answered or sorted, so nothing can be sent */
  busy: boolean;
  /** The request running in this conversation can be stopped */
  onStop?: () => void;
  stopping?: boolean;
  placeholder: string;
  /** Under the field, e.g. why sending is off */
  hint?: string;
  /** Each returns whether it was accepted; the text stays otherwise */
  onAsk: (text: string, mode?: AssistantMode, references?: MentionRef[]) => boolean;
  onCapture: (text: string) => boolean;
  onFocusChange: (focused: boolean) => void;
}

/** Where every request starts. Unsent text is kept in the store, so leaving the page doesn't lose it. */
export function Composer({ textareaRef, busy, onStop, stopping, placeholder, hint, onAsk, onCapture, onFocusChange }: ComposerProps) {
  const { t } = useTranslation();
  const input = useAssistantStore((s) => s.draft);
  const setInput = useAssistantStore((s) => s.setDraft);
  const [mode, setMode] = useState<"ask" | "capture">("ask");
  const [caret, setCaret] = useState(0);
  const [mentions, setMentions] = useState<MentionItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuDismissed, setMenuDismissed] = useState(false);
  const mentionItems = useMentionItems();

  // "/" trigger: a slash at the start or after whitespace, up to the caret
  const trigger = useMemo(() => {
    const before = input.slice(0, caret);
    const m = /(?:^|\s)\/([^\n/]{0,40})$/.exec(before);
    return m ? { query: m[1], start: before.length - m[1].length - 1 } : null;
  }, [input, caret]);
  const filtered = useMemo(() => (trigger ? filterMentionItems(mentionItems, trigger.query) : []), [trigger, mentionItems]);
  const menuOpen = mode === "ask" && !!trigger && !menuDismissed && filtered.length > 0;
  const safeIndex = Math.min(activeIndex, Math.max(filtered.length - 1, 0));

  // Mentions that are still present in the text
  const activeMentions = mode === "ask" ? mentions.filter((m) => input.includes(`"${m.title}"`)) : [];
  const about = activeMentions.length === 1 ? activeMentions[0] : null;

  // Focus on desktop; on phones it would pop the keyboard over the page
  useEffect(() => {
    if (window.matchMedia("(min-width: 768px)").matches) textareaRef.current?.focus();
  }, [textareaRef]);

  const focusAt = (pos: number) =>
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(pos, pos);
    });

  const write = (text: string, pos = text.length) => {
    setInput(text);
    setCaret(pos);
    setMenuDismissed(false);
    setActiveIndex(0);
    focusAt(pos);
  };

  const clear = () => {
    setInput("");
    setCaret(0);
    setMentions([]);
  };

  const canSend = !!input.trim() && !busy;
  const send = () => {
    if (!canSend) return;
    const references = activeMentions.map(toRef);
    const accepted = mode === "capture" ? onCapture(input.trim()) : onAsk(input, "custom", references.length ? references : undefined);
    if (accepted) clear();
  };

  const insertMention = (item: MentionItem) => {
    if (!trigger) return;
    const label = `"${item.title}" `;
    write(input.slice(0, trigger.start) + label + input.slice(caret), trigger.start + label.length);
    setMentions((prev) => (prev.some((m) => m.id === item.id) ? prev : [...prev, item]));
  };

  const removeMention = (item: MentionItem) => {
    write(input.replace(`"${item.title}" `, "").replace(`"${item.title}"`, ""));
    setMentions((prev) => prev.filter((m) => m.id !== item.id));
  };

  // The "/" button does what typing it does, for phones where it's buried in the keyboard
  const openPicker = () => {
    if (trigger) return focusAt(caret);
    const before = input.slice(0, caret);
    const slash = !before || /\s$/.test(before) ? "/" : " /";
    write(before + slash + input.slice(caret), caret + slash.length);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (menuOpen) {
      const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (step) {
        e.preventDefault();
        return setActiveIndex((safeIndex + step + filtered.length) % filtered.length);
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        return insertMention(filtered[safeIndex]);
      }
      if (e.key === "Escape") {
        e.preventDefault();
        return setMenuDismissed(true);
      }
    }
    // isComposing: don't send while an IME is still composing a word
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const options = about ? CONTEXT_OPTIONS[about.type]?.(about.title) ?? [] : [];

  return (
    <div className="relative">
      {about && !menuOpen && options.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pb-2 animate-in fade-in duration-200">
          {options.map((text) => (
            <Button
              key={text}
              type="button"
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => onAsk(text, "custom", [toRef(about)]) && clear()}
              className="max-w-full"
            >
              <span dir="auto" className="truncate">{text}</span>
            </Button>
          ))}
        </div>
      )}

      {menuOpen && <MentionPicker items={filtered} activeIndex={safeIndex} onSelect={insertMention} onHover={setActiveIndex} />}

      <div className="rounded-3xl border border-input bg-card p-2 shadow-sm transition-[border-color,box-shadow] focus-within:border-foreground/25 focus-within:shadow-md">
        {activeMentions.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-2.5 pt-1.5">
            {activeMentions.map((m) => {
              const { icon: Icon } = MENTION_STYLES[m.type];
              return (
                <span key={`${m.type}-${m.id}`} className="inline-flex max-w-56 items-center gap-1 rounded-full bg-muted py-0.5 ps-2 pe-1 text-xs">
                  <Icon className="size-3 shrink-0 text-muted-foreground" />
                  <span dir="auto" className="truncate">{m.title}</span>
                  <button
                    type="button"
                    aria-label={t("assistant.page.remove", { title: m.title })}
                    onClick={() => removeMention(m)}
                    className="cursor-pointer rounded-full p-0.5 text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        <textarea
          ref={textareaRef}
          // empty: the placeholder follows the app's direction
          dir={input ? "auto" : undefined}
          value={input}
          rows={1}
          maxLength={MAX_TEXT}
          aria-label={t("assistant.page.messageLabel")}
          placeholder={mode === "capture" ? t("assistant.capture.placeholderChat") : placeholder}
          onChange={(e) => {
            setInput(e.target.value);
            setCaret(e.target.selectionStart);
            setMenuDismissed(false);
            setActiveIndex(0);
          }}
          onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
          onFocus={() => onFocusChange(true)}
          onBlur={() => onFocusChange(false)}
          onKeyDown={handleKeyDown}
          className="block field-sizing-content max-h-40 min-h-11 w-full resize-none bg-transparent px-2.5 pt-2 pb-1 text-base leading-6 outline-none placeholder:text-muted-foreground sm:text-[15px]"
        />

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("assistant.mention")}
            title={t("assistant.mention")}
            disabled={mode === "capture"}
            // mousedown + preventDefault keeps focus in the textarea, so the keyboard stays up
            onMouseDown={(e) => e.preventDefault()}
            onClick={openPicker}
            className="font-mono text-base font-normal text-muted-foreground"
          >
            /
          </Button>
          <ShortcutsMenu
            disabled={busy}
            onAsk={(m, message) => onAsk(message, m)}
            onCompose={(text) => {
              setMode("ask");
              write(text);
            }}
          />

          <div role="radiogroup" aria-label={t("assistant.capture.modeLabel")} className="flex rounded-full bg-muted p-0.5">
            {(["ask", "capture"] as const).map((m) => {
              const Icon = m === "ask" ? MessageSquare : Inbox;
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={t(m === "ask" ? "assistant.capture.modeAskHint" : "assistant.capture.modeCaptureHint")}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setMode(m)}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                    active ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5" />
                  {t(m === "ask" ? "assistant.capture.modeAsk" : "assistant.capture.modeCapture")}
                </button>
              );
            })}
          </div>

          {onStop ? (
            <Button type="button" size="icon-lg" variant="outline" disabled={stopping} aria-label={t("assistant.page.stop")} title={t("assistant.page.stop")} onClick={onStop} className="ms-auto">
              <Square className="size-3.5 fill-current" />
            </Button>
          ) : (
            <Button
              type="button"
              size="icon-lg"
              aria-label={t("assistant.page.send")}
              disabled={!canSend}
              onClick={send}
              className="ms-auto disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
            >
              <ArrowUp />
            </Button>
          )}
        </div>
      </div>
      {hint && <p className="pt-2 text-center text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
