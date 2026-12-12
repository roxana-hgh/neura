import { useState } from "react";
import { Link } from "react-router-dom";
import { addMinutes, format } from "date-fns";
import { Bell, BellRing, Check, CheckCheck, Clock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  useEnablePush, useNotificationInbox, usePushState,
} from "@/features/notifications/hooks/useNotifications";
import { dueLabel } from "@/features/notifications/lib/notificationText";
import type { InboxTask } from "@/features/notifications/types/notification";
import { useCompleteReminder, useSnoozeReminder } from "@/features/reminders/hooks/useReminders";
import { useTaskCheck } from "@/features/tasks/hooks/useTaskCheck";
import type { Reminder } from "@/features/reminders/types/reminder";
import { useSlowFlag } from "@/hooks/useSlowFlag";
import { PRIORITY_STYLES } from "@/features/tasks/utils/calendar";
import { useTranslation } from "react-i18next";

const PUSH_CTA_KEY = "neura-push-cta-dismissed";
const PUSH_CTA_SNOOZE_DAYS = 14;

function ctaDismissed() {
  try {
    const at = Number(localStorage.getItem(PUSH_CTA_KEY));
    return Boolean(at) && Date.now() - at < PUSH_CTA_SNOOZE_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

function SectionLabel({ children, tone }: { children: React.ReactNode; tone?: "danger" }) {
  return (
    <p className={cn(
      "px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground",
      tone === "danger" && "text-rose-600 dark:text-rose-400",
    )}>
      {children}
    </p>
  );
}

/** Spins round a round "done" button when the save is slow. */
function SlowRing({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -inset-[4px] animate-spin rounded-full border-2 border-primary/20 border-t-primary motion-reduce:animate-none"
    />
  );
}

function TaskRow({ task, overdue }: { task: InboxTask; overdue?: boolean }) {
  const { t } = useTranslation();
  // the circle fills and pops at once; the row leaves when the inbox refreshes (a moment later)
  const { completing, pending, toggle } = useTaskCheck({ id: task.id, completed: false });
  const slow = useSlowFlag(pending);

  return (
    <div className="mx-1 flex h-9 items-center gap-2.5 rounded-md px-2 hover:bg-muted/60">
      <span className="flex size-6 shrink-0 items-center justify-center">
        <button
          type="button"
          onClick={() => toggle(true)}
          disabled={completing}
          aria-busy={slow || undefined}
          aria-label={t("notifications.center.complete", { title: task.title })}
          className={cn(
            "relative flex size-4 cursor-pointer items-center justify-center rounded-full border transition-colors",
            completing
              ? "done-pop border-primary bg-primary text-primary-foreground"
              : "border-muted-foreground/40 text-transparent hover:border-primary hover:text-primary",
          )}
        >
          <Check className="size-2.5" strokeWidth={completing ? 3.5 : 2} />
          <SlowRing show={slow} />
        </button>
      </span>
      <span className={cn("min-w-0 flex-1 truncate text-[13px] transition-colors duration-300", completing && "text-muted-foreground")}>
        <span className={cn(completing && "strike-draw")}>{task.title}</span>
      </span>
      {overdue && (
        <span className="shrink-0 text-[11px] tabular-nums text-rose-600 dark:text-rose-400">
          {format(new Date(task.dueDate), "MMM d")}
        </span>
      )}
      <span className={cn("me-1 size-1.5 shrink-0 rounded-full", PRIORITY_STYLES[task.priority]?.dot)} />
    </div>
  );
}

function ReminderRow({ reminder: r }: { reminder: Reminder }) {
  const { t } = useTranslation();
  const completeReminder = useCompleteReminder();
  const snoozeReminder = useSnoozeReminder();
  const [completing, setCompleting] = useState(false);
  const slow = useSlowFlag(completeReminder.isPending);

  return (
    <div className="mx-1 flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted/60">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">
        <BellRing className="size-3" />
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <p className={cn("truncate text-[13px] font-medium transition-colors duration-300", completing && "text-muted-foreground")}>
          <span className={cn(completing && "strike-draw")}>{r.title}</span>
        </p>
        <p className="truncate text-[11px] text-muted-foreground">{dueLabel(r.nextAt)}</p>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        <Button
          variant="ghost" size="icon" className="size-7 text-muted-foreground" title={t("notifications.center.snooze")} aria-label={t("notifications.center.snooze")}
          disabled={completing}
          onClick={() => snoozeReminder.mutate({ id: r.id, until: addMinutes(new Date(), 10) })}
        >
          <Clock className="size-3.5" />
        </Button>
        <Button
          variant="ghost" size="icon"
          className={cn(
            "relative size-7 text-primary-ink disabled:opacity-100",
            completing && "done-pop bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
          )}
          title={t("notifications.center.done")} aria-label={t("notifications.center.done")}
          disabled={completing}
          aria-busy={slow || undefined}
          onClick={() => {
            setCompleting(true);
            completeReminder.mutate({ id: r.id }, { onError: () => setCompleting(false) });
          }}
        >
          <Check className="size-3.5" strokeWidth={completing ? 3 : 2} />
          <SlowRing show={slow} />
        </Button>
      </div>
    </div>
  );
}

/** Header bell: what needs attention now. Due reminders first, then today's and overdue tasks. */
function NotificationCenter() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [hideCta, setHideCta] = useState(ctaDismissed);
  const { data } = useNotificationInbox();
  const { data: push } = usePushState();
  const enablePush = useEnablePush();

  const reminders = data?.reminders ?? [];
  const today = data?.tasks.today ?? [];
  const overdue = data?.tasks.overdue ?? [];
  const count = reminders.length + today.length + overdue.length;
  const urgent = reminders.length > 0;

  const showCta = push?.supported && !push.enabled && push.permission !== "denied" && !hideCta;

  const dismissCta = () => {
    try {
      localStorage.setItem(PUSH_CTA_KEY, String(Date.now()));
    } catch {
      // fine: hidden for this session only
    }
    setHideCta(true);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative size-8" aria-label={count ? t("notifications.center.labelCount", { count }) : t("notifications.center.label")}>
          {urgent ? <BellRing className="size-4.5 sm:size-5" /> : <Bell className="size-4.5 sm:size-5" />}
          {count > 0 && (
            <span className={cn(
              "absolute top-0.75 end-0.75 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-0.5 text-[9px] font-semibold leading-none ring-2 ring-background",
              urgent ? "bg-rose-500 text-white" : "bg-primary text-primary-foreground",
            )}>
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={6}
        collisionPadding={8}
        className="w-[min(20rem,calc(100vw-1rem))] overflow-hidden p-0"
      >
        <div className="flex h-10 items-center justify-between border-b border-border px-3">
          <p className="text-[13px] font-semibold">
            {t("notifications.center.title")}
            {count > 0 && <span className="ms-1.5 font-normal text-muted-foreground">{count}</span>}
          </p>
          <Link to="/reminders" onClick={() => setOpen(false)} className="text-xs text-muted-foreground hover:text-foreground">
            {t("notifications.center.allReminders")}
          </Link>
        </div>

        <div className="max-h-[min(24rem,60vh)] overflow-y-auto overscroll-contain pb-1.5">
          {count === 0 ? (
            <div className="flex flex-col items-center px-6 py-7 text-center">
              <span className="mb-2 flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                <CheckCheck className="size-4" />
              </span>
              <p className="text-[13px] font-medium">{t("notifications.center.caughtUp")}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{t("notifications.center.caughtUpHint")}</p>
            </div>
          ) : (
            <>
              {reminders.length > 0 && (
                <>
                  <SectionLabel>{t("notifications.center.reminders")}</SectionLabel>
                  {reminders.map((r) => (
                    <ReminderRow key={r.id} reminder={r} />
                  ))}
                </>
              )}

              {today.length > 0 && (
                <>
                  <SectionLabel>{t("notifications.center.dueToday")}</SectionLabel>
                  {today.map((t) => (
                    <TaskRow key={t.id} task={t} />
                  ))}
                </>
              )}

              {overdue.length > 0 && (
                <>
                  <SectionLabel tone="danger">{t("notifications.center.overdue")}</SectionLabel>
                  {overdue.slice(0, 10).map((t) => (
                    <TaskRow key={t.id} task={t} overdue />
                  ))}
                  {overdue.length > 10 && (
                    <Link to="/tasks" onClick={() => setOpen(false)} className="block px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground">
                      +{overdue.length - 10} more in Tasks
                    </Link>
                  )}
                </>
              )}
            </>
          )}
        </div>

        {showCta && (
          <div className="flex items-center gap-2.5 border-t border-border bg-muted/40 px-3 py-2">
            <BellRing className="size-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[13px] font-medium">{t("notifications.center.neverMiss")}</p>
              <p className="truncate text-[11px] text-muted-foreground">{t("notifications.center.neverMissHint")}</p>
            </div>
            <Button size="sm" className="shrink-0" disabled={enablePush.isPending} onClick={() => enablePush.mutate()}>
              {t("notifications.center.turnOn")}
            </Button>
            <button
              type="button"
              onClick={dismissCta}
              aria-label={t("notifications.center.notNow")}
              className="-me-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export default NotificationCenter;
