import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Bell, Check, CornerDownLeft, Lightbulb, ListTodo, Sparkles, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useReminderCounts } from "@/features/reminders/hooks/useReminders";
import { useBrainstorms, useCreateBrainstorm } from "@/features/brainstorms/hooks/useBrainstorms";
import { isNew } from "@/features/brainstorms/lib/brainstormText";
import { useTasks } from "@/features/tasks/hooks/useTasks";
import { getTaskStats } from "@/features/tasks/utils/taskStats";
import { hidesDock } from "@/layouts/bottomChrome";
import { cn } from "@/lib/utils";

const CAPTURE_MAX = 5000;

/** On md+ the FAB floats over the page, so it is also hidden where it would cover the chat input.
 *  On phones it sits in the dock row, below the input, so it stays there. */
const isAssistant = (pathname: string) => /^\/assistant/.test(pathname);

interface QuickAccessItem {
  to: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  iconClass: string;
}

/** Quick capture: Enter sends the thought to the Brainstorms inbox, Shift+Enter adds a line */
function QuickCapture({ autoFocus }: { autoFocus: boolean }) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const [savedFlash, setSavedFlash] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const create = useCreateBrainstorm();

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const save = () => {
    const content = text.trim();
    if (!content) return;
    setText(""); // clear at once; put it back if saving fails
    create.mutate(content, {
      onSuccess: () => {
        setSavedFlash(true);
        window.setTimeout(() => setSavedFlash(false), 1400);
      },
      onError: () => setText(content),
    });
    inputRef.current?.focus();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="w-80 max-w-[calc(100vw-2.5rem)] rounded-xl border border-border bg-card p-3 shadow-md transition-shadow focus-within:border-primary/40 fill-mode-backwards animate-in fade-in slide-in-from-bottom-2 duration-200"
    >
      <div className="flex gap-2.5">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400">
          <Lightbulb className="size-4" />
        </span>
        <textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              save();
            }
          }}
          rows={1}
          maxLength={CAPTURE_MAX}
          dir="auto"
          placeholder={t("quickAccess.capturePlaceholder")}
          aria-label={t("quickAccess.captureLabel")}
          className="field-sizing-content max-h-40 min-h-7 min-w-0 flex-1 resize-none bg-transparent py-1 text-sm leading-relaxed outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 ps-9.5">
        <p
          className={cn(
            "inline-flex items-center gap-1 text-[11px] transition-colors",
            savedFlash ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground",
          )}
        >
          {savedFlash ? (
            <>
              <Check className="size-3" /> {t("quickAccess.saved")}
            </>
          ) : (
            t("quickAccess.goesToInbox")
          )}
        </p>
        <Button type="submit" size="sm" disabled={!text.trim()}>
          <span className="text-xs">{t("quickAccess.capture")}</span> <CornerDownLeft className="size-3.5" />
        </Button>
      </div>
    </form>
  );
}

/** Floating speed-dial (bottom end corner, beside the MobileDock on phones) on every page: quick capture + shortcuts with live hints */
function QuickAccessFab() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  // the page it was opened on: navigating anywhere (links, back button, search palette…) closes it
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (next: boolean) => setOpenOn(next ? pathname : null);
  const { data: reminderCounts } = useReminderCounts();
  const { data: inbox } = useBrainstorms("inbox");
  const { data: tasks, isPending: tasksPending } = useTasks();
  const stats = useMemo(() => getTaskStats(tasks ?? []), [tasks]);

  // focus the capture box on open only with a mouse; on phones it would pop the keyboard over the menu
  const finePointer = typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

  const tasksHint = tasksPending
    ? undefined
    : stats.overdue
      ? t("quickAccess.tasksOverdue", { overdue: stats.overdue, today: stats.dueToday })
      : t("quickAccess.tasksDue", { today: stats.dueToday, open: stats.open });

  const remindersHint = reminderCounts
    ? reminderCounts.overdue
      ? t("quickAccess.remindersOverdue", { count: reminderCounts.overdue })
      : reminderCounts.today
        ? t("quickAccess.remindersToday", { count: reminderCounts.today })
        : t("quickAccess.nothingToday")
    : undefined;

  const freshCount = inbox?.filter(isNew).length ?? 0;
  const brainstormsHint = inbox
    ? inbox.length
      ? freshCount
        ? t("quickAccess.inboxWithNew", { count: inbox.length, fresh: freshCount })
        : t("quickAccess.inbox", { count: inbox.length })
      : t("quickAccess.jotDown")
    : undefined;

  const items: QuickAccessItem[] = [
    {
      to: "/assistant",
      label: t("quickAccess.assistant"),
      hint: t("quickAccess.assistantHint"),
      icon: <Sparkles className="size-4.5" />,
      iconClass: "bg-primary text-primary-foreground",
    },
    {
      to: "/brainstorms",
      label: t("quickAccess.brainstorms"),
      hint: brainstormsHint,
      icon: <Lightbulb className="size-4.5" />,
      iconClass: "bg-violet-500 text-white",
    },
    {
      to: "/reminders",
      label: t("quickAccess.reminders"),
      hint: remindersHint,
      icon: <Bell className="size-4.5" />,
      iconClass: "bg-amber-500 text-white",
    },
    {
      to: "/tasks",
      label: t("quickAccess.tasks"),
      hint: tasksHint,
      icon: <ListTodo className="size-4.5" />,
      iconClass: "bg-sky-500 text-white",
    },
  ];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (hidesDock(pathname)) return null;

  return (
    <>
      {/* click-away layer */}
      {open && (
        <button
          type="button"
          aria-label={t("quickAccess.close")}
          tabIndex={-1}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 cursor-default bg-background/40 backdrop-blur-[2px] animate-in fade-in duration-150"
        />
      )}

      {/* phones: in line with the MobileDock (same bottom gap and height); md+: bottom end corner */}
      <div
        className={cn(
          "fixed end-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-3 md:end-5 md:bottom-[calc(1.25rem+env(safe-area-inset-bottom))]",
          isAssistant(pathname) && "md:hidden",
        )}
      >
        {open && (
          <div id="quick-access-menu" className="flex flex-col items-end gap-2.5">
            <QuickCapture autoFocus={finePointer} />
            <nav aria-label={t("quickAccess.title")} className="flex flex-col items-end gap-2.5">
              {items.map((item, i) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  style={{ animationDelay: `${(items.length - 1 - i) * 40}ms` }}
                  className="group flex items-center gap-3 fill-mode-backwards animate-in fade-in slide-in-from-bottom-2 duration-200"
                >
                  <span className="rounded-xl border border-border bg-card px-3 py-1.5 text-end shadow-md">
                    <span className="block text-sm font-medium">{item.label}</span>
                    {item.hint && <span className="block text-[11px] text-muted-foreground">{item.hint}</span>}
                  </span>
                  <span
                    className={cn(
                      "flex size-11 items-center justify-center rounded-xl shadow-md transition-transform group-hover:scale-105",
                      item.iconClass,
                    )}
                  >
                    {item.icon}
                  </span>
                </Link>
              ))}
            </nav>
          </div>
        )}

        <button
          type="button"
          aria-label={open ? t("quickAccess.close") : t("quickAccess.title")}
          aria-expanded={open}
          aria-controls="quick-access-menu"
          title={t("quickAccess.title")}
          onClick={() => setOpen(!open)}
          className="flex size-14 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-transform hover:scale-105 active:scale-95 [-webkit-tap-highlight-color:transparent] md:rounded-2xl"
        >
          <span className={cn("transition-transform duration-200", open && "rotate-90")}>
            {open ? <X className="size-6" /> : <Zap className="size-6" />}
          </span>
        </button>
      </div>
    </>
  );
}

export default QuickAccessFab;
