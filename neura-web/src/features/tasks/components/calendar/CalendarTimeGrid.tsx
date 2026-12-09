import { useEffect, useRef, useState } from "react";
import { addMinutes, differenceInMinutes, format, isToday, startOfDay } from "date-fns";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Task } from "@/features/tasks/types/task";
import { CalendarTaskChip } from "@/features/tasks/components/calendar/CalendarTaskChip";
import { dayKey, isTaskOverdue, PRIORITY_STYLES } from "@/features/tasks/utils/calendar";
import {
  blockHeight, coversWholeDay, HOUR_HEIGHT, layoutItems, timedItemsForDay, type PlacedItem,
} from "@/features/tasks/utils/timeGrid";
import { CalendarEventChip } from "@/features/events/components/CalendarEventChip";
import { eventColor } from "@/features/events/lib/eventColors";
import { formatClock } from "@/features/events/lib/eventTime";
import type { EventOccurrence } from "@/features/events/types/event";
import { formatDueTime } from "@/lib/time";
import { cn } from "@/lib/utils";

interface Props {
  days: Date[];
  tasksByDay: Map<string, Task[]>;
  eventsByDay: Map<string, EventOccurrence[]>;
  onOpenTask: (task: Task) => void;
  onOpenEvent: (o: EventOccurrence) => void;
  /** Day header / "+N more" in the all-day lane: opens the day overview */
  onSelectDay: (day: Date) => void;
  /** Click on an empty slot: a new event starting there */
  onCreateEvent: (start: Date) => void;
  /** Week: a header row with each day's name and number */
  showDayHeader?: boolean;
  /** All-day items shown per day before "+N more" */
  laneLimit?: number;
  className?: string;
}

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const GUTTER = "3.25rem";

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** Hourly grid: an all-day lane on top, then timed events and timed tasks placed at their time. */
export function CalendarTimeGrid({
  days,
  tasksByDay,
  eventsByDay,
  onOpenTask,
  onOpenEvent,
  onSelectDay,
  onCreateEvent,
  showDayHeader = true,
  laneLimit = 3,
  className,
}: Props) {
  const { t } = useTranslation();
  const now = useNow();
  const scrollRef = useRef<HTMLDivElement>(null);
  const columns = { gridTemplateColumns: `${GUTTER} repeat(${days.length}, minmax(0, 1fr))` };
  const showsToday = days.some((d) => isToday(d));

  // Open on the working day: an hour before now when today is visible, else 7:30
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const minutes = showsToday ? differenceInMinutes(new Date(), startOfDay(new Date())) - 60 : 7.5 * 60;
    el.scrollTop = Math.max(0, (minutes / 60) * HOUR_HEIGHT);
    // only when the grid mounts (it's keyed by the visible period)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const perDay = days.map((day) => {
    const tasks = tasksByDay.get(dayKey(day)) ?? [];
    const events = eventsByDay.get(dayKey(day)) ?? [];
    return {
      day,
      tasks,
      lane: [
        ...events.filter((o) => coversWholeDay(o, day)).map((o) => ({ key: `e-${o.id}-${o.occurrenceStart}`, event: o })),
        ...tasks.filter((task) => !task.due_time).map((task) => ({ key: task.id, task })),
      ],
      placed: layoutItems(timedItemsForDay(day, tasks, events)),
    };
  });
  const hasLane = perDay.some((d) => d.lane.length > 0);

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs", className)}>
      {/* Day names */}
      {showDayHeader && (
        <div className="grid border-b border-border bg-muted/30" style={columns}>
          <div />
          {perDay.map(({ day, tasks }) => {
            const today = isToday(day);
            const open = tasks.filter((x) => !x.completed).length;
            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => onSelectDay(day)}
                aria-label={t("tasks.calendar.dayLabel", { date: format(day, "EEEE, MMMM d"), count: tasks.length })}
                className="group flex cursor-pointer flex-col items-center gap-0.5 border-s border-border/60 py-2 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <span className={cn("text-[11px] font-semibold uppercase tracking-wider", today ? "text-primary" : "text-muted-foreground")}>
                  {format(day, "EEE")}
                </span>
                <span
                  className={cn(
                    "inline-flex size-8 items-center justify-center rounded-full text-base font-semibold tabular-nums",
                    today ? "bg-primary text-primary-foreground" : "text-foreground group-hover:bg-accent",
                  )}
                >
                  {format(day, "d")}
                </span>
                <span className="h-3.5 text-[10px] tabular-nums text-muted-foreground">
                  {tasks.length > 0 && (open === 0 ? <Check className="size-3 text-emerald-500" /> : t("tasks.calendar.open", { count: open }))}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* All-day lane: all-day events and tasks without a time */}
      {hasLane && (
        <div className="grid border-b border-border" style={columns}>
          <div className="px-1 pt-1.5 text-end text-[10px] leading-tight text-muted-foreground">{t("tasks.calendar.allDay")}</div>
          {perDay.map(({ day, lane }) => (
            <div key={day.toISOString()} className="flex min-w-0 flex-col gap-0.5 border-s border-border/60 p-1">
              {lane.slice(0, laneLimit).map((item) =>
                "event" in item ? (
                  <CalendarEventChip key={item.key} occurrence={item.event} day={day} onOpen={onOpenEvent} />
                ) : (
                  <CalendarTaskChip key={item.key} task={item.task} onOpen={onOpenTask} hideTime />
                ),
              )}
              {lane.length > laneLimit && (
                <button
                  type="button"
                  onClick={() => onSelectDay(day)}
                  className="cursor-pointer rounded-md px-1.5 text-start text-[10px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  {t("tasks.calendar.more", { count: lane.length - laneLimit })}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Hours */}
      <div ref={scrollRef} className="custom-scrollbar min-h-0 flex-1 overflow-y-auto">
        <div className="relative grid" style={{ ...columns, height: 24 * HOUR_HEIGHT }}>
          <div className="relative">
            {HOURS.slice(1).map((h) => (
              <span
                key={h}
                className="absolute end-1.5 -translate-y-1/2 text-[10px] tabular-nums text-muted-foreground"
                style={{ top: h * HOUR_HEIGHT }}
              >
                {formatDueTime(`${String(h).padStart(2, "0")}:00`).replace(":00", "")}
              </span>
            ))}
          </div>

          {perDay.map(({ day, placed }) => (
            <div
              key={day.toISOString()}
              title={t("tasks.calendar.slotHint")}
              onClick={(e) => {
                const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
                const minutes = Math.min(23 * 60 + 30, Math.floor((y / HOUR_HEIGHT) * 2) * 30);
                onCreateEvent(addMinutes(startOfDay(day), minutes));
              }}
              className={cn("relative cursor-cell border-s border-border/60", isToday(day) && "bg-primary/3")}
              style={{
                backgroundImage: "linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
                backgroundSize: `100% ${HOUR_HEIGHT}px`,
              }}
            >
              {placed.map((p) => (
                <GridBlock key={p.item.key} placed={p} onOpenTask={onOpenTask} onOpenEvent={onOpenEvent} />
              ))}

              {isToday(day) && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 z-20 h-0.5 bg-red-500"
                  style={{ top: (differenceInMinutes(now, startOfDay(now)) / 60) * HOUR_HEIGHT }}
                >
                  <span className="absolute -start-1 -top-0.75 size-2 rounded-full bg-red-500" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function GridBlock({
  placed: { item, col, cols },
  onOpenTask,
  onOpenEvent,
}: {
  placed: PlacedItem;
  onOpenTask: (task: Task) => void;
  onOpenEvent: (o: EventOccurrence) => void;
}) {
  const height = blockHeight(item.start, item.end);
  const style = {
    top: (item.start / 60) * HOUR_HEIGHT,
    height: height - 2,
    insetInlineStart: `calc(${(col / cols) * 100}% + 2px)`,
    width: `calc(${100 / cols}% - 4px)`,
  };
  const roomy = height >= 40;

  if (item.kind === "event") {
    const o = item.occurrence;
    const start = new Date(o.occurrenceStart);
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenEvent(o);
        }}
        style={style}
        className="absolute z-10 cursor-pointer overflow-hidden rounded-md bg-card text-start shadow-xs ring-1 ring-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          className={cn(
            "flex h-full flex-col border-s-[3px] border-current px-1.5 py-0.5 transition hover:brightness-95 dark:hover:brightness-125",
            eventColor(o.color).chip,
          )}
        >
          <span className={cn("text-[11px] font-semibold leading-tight", roomy ? "line-clamp-2" : "truncate")} dir="auto">
            {o.title}
          </span>
          {roomy && (
            <span className="truncate text-[10px] tabular-nums opacity-80">
              {formatClock(start)} – {formatClock(new Date(o.occurrenceEnd))}
            </span>
          )}
          {height >= 64 && o.location && <span className="truncate text-[10px] opacity-80" dir="auto">{o.location}</span>}
        </span>
      </button>
    );
  }

  const task = item.task;
  const overdue = isTaskOverdue(task);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpenTask(task);
      }}
      style={style}
      className={cn(
        "absolute z-10 flex cursor-pointer items-start gap-1 overflow-hidden rounded-md border bg-card px-1.5 py-0.5 text-start shadow-xs transition-colors",
        "before:absolute before:inset-y-1 before:start-0.5 before:w-0.5 before:rounded-full",
        "hover:border-foreground/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        PRIORITY_STYLES[task.priority].bar,
        overdue && "border-red-500/40 bg-red-50 dark:bg-red-950/40",
        task.completed && "opacity-60",
      )}
    >
      <span
        className={cn(
          "mt-px ms-0.5 flex size-3 shrink-0 items-center justify-center rounded-full border",
          task.completed ? "border-emerald-500 bg-emerald-500 text-white" : "border-muted-foreground/50",
        )}
      >
        {task.completed && <Check className="size-2.5" strokeWidth={3} />}
      </span>
      <span className="min-w-0">
        <span className={cn("block truncate text-[11px] font-medium leading-tight", task.completed && "line-through")} dir="auto">
          {task.title}
        </span>
        {roomy && task.due_time && (
          <span className={cn("block text-[10px] tabular-nums text-muted-foreground", overdue && "text-red-600 dark:text-red-400")}>
            {formatDueTime(task.due_time)}
          </span>
        )}
      </span>
    </button>
  );
}
