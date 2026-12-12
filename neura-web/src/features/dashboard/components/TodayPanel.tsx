import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { differenceInMinutes } from "date-fns";
import { Bell, CalendarClock, Check, CircleCheck, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { PRESSABLE } from "@/features/dashboard/utils/styles";
import DayRuler from "@/features/dashboard/components/DayRuler";
import { habitsToday, type Timeline, type TimelineItem, type TodaySummary } from "@/features/dashboard/utils/agenda";
import { formatClock, isHappening } from "@/features/events/lib/eventTime";
import { eventColor } from "@/features/events/lib/eventColors";
import type { EventOccurrence } from "@/features/events/types/event";
import type { Task } from "@/features/tasks/types/task";
import { PRIORITY_STYLES } from "@/features/tasks/utils/calendar";
import type { HabitsResponse } from "@/features/habits/types/habit";
import { useHabitTogglePending, useToggleHabitEntry } from "@/features/habits/hooks/useHabits";
import { useSlowFlag } from "@/hooks/useSlowFlag";

interface Props {
  timeline: Timeline;
  summary: TodaySummary;
  now: Date;
  habits: HabitsResponse | undefined;
  loading: { tasks: boolean; agenda: boolean; habits: boolean };
  onOpenTask: (task: Task) => void;
  onOpenEvent: (occurrence: EventOccurrence) => void;
}

// ── Now / next ─────────────────────────────────────────────────────────────

function itemTitle(item: TimelineItem) {
  if (item.kind === "event") return item.occurrence.title;
  if (item.kind === "task") return item.task.title;
  return item.reminder.title;
}

function NowNext({ timeline, now, onOpenTask, onOpenEvent }: Pick<Props, "timeline" | "now" | "onOpenTask" | "onOpenEvent">) {
  const { t } = useTranslation();
  const live = timeline.items.find((i) => i.kind === "event" && isHappening(i.start, i.end, now));
  const next = timeline.items.find(
    (i) => i.start > now && i !== live && !(i.kind === "task" && i.task.completed),
  );
  const item = live ?? next;

  if (!item) {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <CircleCheck className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{t("dashboard.today.nextUp")}</p>
          <p className="truncate text-base font-medium">{t("dashboard.today.nothingNext")}</p>
        </div>
      </div>
    );
  }

  const minutes = Math.max(1, differenceInMinutes(item.start, now, { roundingMethod: "ceil" }));
  const when = live
    ? t("dashboard.today.until", { time: formatClock(item.end) })
    : minutes < 60
      ? t("dashboard.today.inMinutes", { count: minutes })
      : t("dashboard.today.at", { time: formatClock(item.start) });

  const tile =
    item.kind === "event"
      ? eventColor(item.occurrence.color).chip
      : item.kind === "task"
        ? "bg-muted text-foreground"
        : "bg-amber-500/12 text-amber-600 dark:text-amber-400";
  const Icon = item.kind === "reminder" ? Bell : item.kind === "task" ? Check : CalendarClock;

  const body = (
    <>
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", tile)}>
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-xs", live ? "font-medium text-destructive" : "text-muted-foreground")}>
          {live ? t("dashboard.today.happeningNow") : t("dashboard.today.nextUp")}
        </span>
        <span className="block truncate text-base font-medium tracking-tight" dir="auto">{itemTitle(item)}</span>
        <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <span className="shrink-0 tabular-nums text-foreground">{when}</span>
          {item.kind === "event" && item.occurrence.location && (
            <span className="flex min-w-0 items-center gap-1">
              <MapPin className="size-3 shrink-0" />
              <span className="truncate" dir="auto">{item.occurrence.location}</span>
            </span>
          )}
          {item.kind === "task" && (
            <span className="flex items-center gap-1">
              <span className={cn("size-1.5 rounded-full", PRIORITY_STYLES[item.task.priority].dot)} />
              {PRIORITY_STYLES[item.task.priority].label}
            </span>
          )}
        </span>
      </span>
    </>
  );

  const className = cn("-m-2 flex min-w-0 items-center gap-3 rounded-xl p-2 text-start", PRESSABLE);
  if (item.kind === "reminder") {
    return <Link to="/reminders" className={className}>{body}</Link>;
  }
  return (
    <button
      type="button"
      className={cn(className, "w-[calc(100%+1rem)]")}
      onClick={() => (item.kind === "event" ? onOpenEvent(item.occurrence) : onOpenTask(item.task))}
    >
      {body}
    </button>
  );
}

// ── Figures ────────────────────────────────────────────────────────────────

function Figure({
  to, label, value, total, hint, tone, ratio, isLoading,
}: {
  to: string;
  label: string;
  value: number;
  total?: number;
  hint: ReactNode;
  tone?: string;
  ratio?: number;
  isLoading: boolean;
}) {
  return (
    <Link to={to} className={cn("flex min-w-0 flex-col rounded-xl px-3 py-2.5", PRESSABLE)}>
      <span className="truncate text-xs text-muted-foreground">{label}</span>
      {isLoading ? (
        <span className="mt-1.5 mb-1 block h-6 w-10 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
      ) : (
        <span className={cn("mt-0.5 text-2xl font-semibold leading-tight tracking-tight tabular-nums", tone)}>
          {value}
          {total !== undefined && total > 0 && (
            <span className="text-sm font-normal tracking-normal text-muted-foreground">/{total}</span>
          )}
        </span>
      )}
      {ratio !== undefined && (
        <span className="mt-1 block h-1 overflow-hidden rounded-full bg-muted">
          <span
            className="block h-full w-full rounded-full bg-primary transition-transform duration-500 motion-reduce:transition-none ltr:origin-left rtl:origin-right"
            style={{ transform: `scaleX(${ratio})` }}
          />
        </span>
      )}
      <span className="mt-1 truncate text-[11px] text-muted-foreground">{hint}</span>
    </Link>
  );
}

// ── Habits check-in ────────────────────────────────────────────────────────

type Habit = HabitsResponse["habits"][number];

/** One habit as a pill: tap to check in. Pops when checked, a ring spins round it if the save is slow. */
function CheckInChip({ habit, today, onToggle }: { habit: Habit; today: string; onToggle: () => void }) {
  const [pop, setPop] = useState(false);
  const slow = useSlowFlag(useHabitTogglePending(habit.id, today));
  const done = habit.doneToday;

  return (
    <button
      type="button"
      aria-pressed={done}
      aria-busy={slow || undefined}
      onClick={() => {
        setPop(!done);
        onToggle();
      }}
      style={{ "--habit": habit.color } as CSSProperties}
      className={cn(
        "habit-tint inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border ps-2 pe-3 text-sm",
        "outline-none transition-[background-color,border-color,transform] duration-150 focus-visible:ring-[3px] focus-visible:ring-ring/40",
        "active:scale-[0.96] motion-reduce:active:scale-100",
        done
          ? "border-transparent bg-foreground/[0.07] text-foreground"
          : "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground",
      )}
    >
      <span
        className={cn(
          "relative flex size-4 shrink-0 items-center justify-center rounded-full border-[1.5px] border-(--habit)",
          done && "bg-(--habit-fill) text-(--habit-ink)",
          done && pop && "done-pop",
        )}
      >
        {done && <Check className="size-2.5" strokeWidth={3.5} />}
        {slow && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[4px] animate-spin rounded-full border-2 border-foreground/10 border-t-(--habit) motion-reduce:animate-none"
          />
        )}
      </span>
      <span className="truncate" dir="auto">{habit.title}</span>
    </button>
  );
}

function HabitCheckIn({ habits }: { habits: HabitsResponse }) {
  const { t } = useTranslation();
  const toggle = useToggleHabitEntry();
  const today = habits.today;
  const active = habits.habits.filter(
    (h) => !h.isArchived && h.startKey <= today && (h.lastKey === null || h.lastKey >= today),
  );
  if (!active.length) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="me-1 text-xs text-muted-foreground">{t("dashboard.today.checkIn")}</span>
      {active.map((h) => (
        <CheckInChip key={h.id} habit={h} today={today} onToggle={() => toggle.mutate({ habitId: h.id, date: today })} />
      ))}
    </div>
  );
}

// ── Panel ──────────────────────────────────────────────────────────────────

/** The day in one look: what's on now or next, the day's numbers, the hours as a strip, habit check-ins. */
export default function TodayPanel({ timeline, summary, now, habits, loading, onOpenTask, onOpenEvent }: Props) {
  const { t } = useTranslation();

  const habitsDone = useMemo(() => habitsToday(habits), [habits]);

  const tasksLeft = summary.tasksTotal - summary.tasksDone;
  const nextEvent = timeline.items.find((i) => i.kind === "event" && i.start > now);

  return (
    <section aria-label={t("dashboard.today.title")} className="rounded-2xl border border-border bg-card">
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-6">
        {loading.agenda ? (
          <div className="flex items-center gap-3">
            <div className="size-10 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-16 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="h-4 w-3/5 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            </div>
          </div>
        ) : (
          <NowNext timeline={timeline} now={now} onOpenTask={onOpenTask} onOpenEvent={onOpenEvent} />
        )}

        <div className="-mx-2 grid grid-cols-2 sm:grid-cols-4 lg:mx-0">
          <Figure
            to="/tasks"
            isLoading={loading.tasks}
            label={t("dashboard.stats.dueToday")}
            value={tasksLeft}
            total={summary.tasksTotal}
            ratio={summary.tasksTotal ? summary.tasksDone / summary.tasksTotal : undefined}
            hint={tasksLeft ? t("dashboard.stats.dueTodayHint") : t("dashboard.stats.nothingDue")}
          />
          <Figure
            to="/tasks"
            isLoading={loading.tasks}
            label={t("dashboard.stats.overdue")}
            value={summary.overdue}
            tone={summary.overdue ? "text-destructive" : undefined}
            hint={summary.overdue ? t("dashboard.stats.overdueHint") : t("dashboard.stats.onTrack")}
          />
          <Figure
            to="/calendar"
            isLoading={loading.agenda}
            label={t("dashboard.stats.eventsToday")}
            value={summary.events}
            hint={
              nextEvent
                ? t("dashboard.stats.nextEventAt", { time: formatClock(nextEvent.start) })
                : summary.events
                  ? t("dashboard.stats.eventsLater")
                  : t("dashboard.stats.noEvents")
            }
          />
          <Figure
            to="/habits"
            isLoading={loading.habits}
            label={t("dashboard.stats.habitsToday")}
            value={habitsDone.done}
            total={habitsDone.total}
            ratio={habitsDone.total ? habitsDone.done / habitsDone.total : undefined}
            hint={
              habitsDone.total > 0 && habitsDone.done === habitsDone.total
                ? t("dashboard.stats.allDone")
                : t("dashboard.stats.checkedIn")
            }
          />
        </div>
      </div>

      <div className="space-y-3 border-t border-border/70 px-4 pt-3.5 pb-4">
        {loading.agenda ? (
          <div className="h-11 animate-pulse rounded-xl bg-muted/60 motion-reduce:animate-none" />
        ) : (
          <DayRuler timeline={timeline} now={now} />
        )}
        {habits && <HabitCheckIn habits={habits} />}
      </div>
    </section>
  );
}
