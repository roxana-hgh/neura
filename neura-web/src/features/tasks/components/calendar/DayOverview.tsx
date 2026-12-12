import { differenceInMinutes, isToday, startOfDay } from "date-fns";
import { CalendarCheck, Clock, ListTodo, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Task } from "@/features/tasks/types/task";
import EmptyState from "@/components/shared/EmptyState";
import { CalendarWeekTaskCard } from "@/features/tasks/components/calendar/CalendarWeekTaskCard";
import { isTaskOverdue } from "@/features/tasks/utils/calendar";
import { coversWholeDay, timedItemsForDay } from "@/features/tasks/utils/timeGrid";
import { CalendarEventCard } from "@/features/events/components/CalendarEventChip";
import type { EventOccurrence } from "@/features/events/types/event";
import { cn } from "@/lib/utils";

interface Props {
  day: Date;
  tasks: Task[];
  events: EventOccurrence[];
  onOpenTask: (task: Task) => void;
  onOpenEvent: (o: EventOccurrence) => void;
  className?: string;
}

function Section({ icon: Icon, title, count, children }: { icon: typeof Sun; title: string; count: number; children: React.ReactNode }) {
  return (
    <section className="space-y-1.5">
      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Icon className="size-3.5" />
        {title}
        <span className="tabular-nums font-normal">· {count}</span>
      </h3>
      <div className="space-y-1.5">{children}</div>
    </section>
  );
}

function Stat({ value, label, tone }: { value: number | string; label: string; tone?: "danger" | "success" }) {
  return (
    <div
      className={cn(
        "flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5",
        tone === "danger" && "border-red-500/30 bg-red-500/5",
      )}
    >
      <p
        className={cn(
          "text-base font-semibold tabular-nums leading-tight",
          tone === "danger" && "text-red-600 dark:text-red-400",
          tone === "success" && "text-emerald-600 dark:text-emerald-400",
        )}
      >
        {value}
      </p>
      <p className="truncate text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

/**
 * Everything on one day, readable at a glance: a summary, all-day events,
 * the timed schedule (events and timed tasks in order, with a "now" line today)
 * and the tasks without a time.
 */
export function DayOverview({ day, tasks, events, onOpenTask, onOpenEvent, className }: Props) {
  const { t } = useTranslation();

  const allDay = events.filter((o) => coversWholeDay(o, day));
  const schedule = timedItemsForDay(day, tasks, events);
  const anytime = tasks.filter((task) => !task.due_time);
  const done = tasks.filter((task) => task.completed).length;
  const overdue = tasks.filter(isTaskOverdue).length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  // today: where the "now" line goes in the schedule
  const nowMinutes = isToday(day) ? differenceInMinutes(new Date(), startOfDay(day)) : null;
  const nowIndex = nowMinutes === null ? -1 : schedule.findIndex((i) => i.start >= nowMinutes);

  if (tasks.length === 0 && events.length === 0) {
    return (
      <EmptyState
        compact
        icon={CalendarCheck}
        title={t("tasks.calendar.nothingPlanned")}
        description={t("tasks.calendar.nothingPlannedHint")}
        className={className}
      />
    );
  }

  const nowLine = (
    <div key="now" className="flex items-center gap-2 py-0.5 text-[10px] font-semibold text-red-600 dark:text-red-400">
      <span className="size-2 rounded-full bg-red-500" />
      {t("tasks.calendar.now")}
      <span className="h-px flex-1 bg-red-500/60" />
    </div>
  );

  return (
    <div className={cn("space-y-4", className)}>
      {/* Summary */}
      <div className="space-y-2">
        <div className="flex gap-2">
          <Stat value={events.length} label={t("tasks.calendar.eventsLabel", { count: events.length })} />
          <Stat value={tasks.length - done} label={t("tasks.calendar.openLabel", { count: tasks.length - done })} />
          {overdue > 0 ? (
            <Stat value={overdue} label={t("tasks.sections.overdue")} tone="danger" />
          ) : (
            <Stat value={`${done}/${tasks.length}`} label={t("tasks.calendar.doneLabel")} tone={tasks.length > 0 && done === tasks.length ? "success" : undefined} />
          )}
        </div>
        {tasks.length > 0 && (
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <div className="bar-fill h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${percent}%` }} />
          </div>
        )}
      </div>

      {allDay.length > 0 && (
        <Section icon={Sun} title={t("tasks.calendar.allDay")} count={allDay.length}>
          {allDay.map((o) => (
            <CalendarEventCard key={`${o.id}-${o.occurrenceStart}`} occurrence={o} onOpen={onOpenEvent} />
          ))}
        </Section>
      )}

      {schedule.length > 0 && (
        <Section icon={Clock} title={t("tasks.calendar.schedule")} count={schedule.length}>
          {schedule.flatMap((item, i) => [
            ...(i === nowIndex ? [nowLine] : []),
            item.kind === "event" ? (
              <CalendarEventCard key={item.key} occurrence={item.occurrence} onOpen={onOpenEvent} />
            ) : (
              <CalendarWeekTaskCard key={item.key} task={item.task} onOpen={onOpenTask} />
            ),
          ])}
          {nowMinutes !== null && nowIndex === -1 && nowLine}
        </Section>
      )}

      {anytime.length > 0 && (
        <Section icon={ListTodo} title={t("tasks.calendar.anytime")} count={anytime.length}>
          {anytime.map((task) => (
            <CalendarWeekTaskCard key={task.id} task={task} onOpen={onOpenTask} />
          ))}
        </Section>
      )}
    </div>
  );
}
