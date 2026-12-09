import { format, isSameMonth, isToday, isWeekend } from "date-fns";
import { Check } from "lucide-react";
import type { Task } from "@/features/tasks/types/task";
import { CalendarTaskChip } from "@/features/tasks/components/calendar/CalendarTaskChip";
import { CalendarEventChip } from "@/features/events/components/CalendarEventChip";
import { eventColor } from "@/features/events/lib/eventColors";
import type { EventOccurrence } from "@/features/events/types/event";
import {
  dayKey,
  isTaskOverdue,
  PRIORITY_STYLES,
} from "@/features/tasks/utils/calendar";
import { getWeekdayLabels, type WeekStartsOn } from "@/lib/weekStart";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface Props {
  cursor: Date;
  days: Date[];
  weekStartsOn: WeekStartsOn;
  tasksByDay: Map<string, Task[]>;
  eventsByDay: Map<string, EventOccurrence[]>;
  /** Click on a cell (or "+N more"): the day overview */
  onSelectDay: (day: Date) => void;
  /** Click on a chip: that item's details */
  onOpenTask: (task: Task) => void;
  onOpenEvent: (o: EventOccurrence) => void;
}

export function CalendarMonthView({ cursor, days, weekStartsOn, tasksByDay, eventsByDay, onSelectDay, onOpenTask, onOpenEvent }: Props) {
  const { t } = useTranslation();
  const weekdays = getWeekdayLabels(weekStartsOn);

  return (
    <div className="flex-1 flex flex-col min-h-0 rounded-xl border border-border overflow-hidden bg-card shadow-xs">
      {/* Weekday header */}
      <div className="grid grid-cols-7 border-b border-border bg-muted/30">
        {weekdays.map((d) => (
          <div
            key={d}
            className="py-2 text-center text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
          >
            <span className="sm:hidden">{d[0]}</span>
            <span className="hidden sm:inline">{d}</span>
          </div>
        ))}
      </div>

      {/* Day cells */}
      <div className="flex-1 grid grid-cols-7 auto-rows-fr min-h-0">
        {days.map((day) => {
          const dayTasks = tasksByDay.get(dayKey(day)) ?? [];
          const dayEvents = eventsByDay.get(dayKey(day)) ?? [];
          // sm+ chips: events (they have a time) first, then tasks
          const chips = [
            ...dayEvents.map((o) => ({ key: `e-${o.id}-${o.occurrenceStart}`, node: <CalendarEventChip occurrence={o} day={day} onOpen={onOpenEvent} /> })),
            ...dayTasks.map((task) => ({ key: task.id, node: <CalendarTaskChip task={task} onOpen={onOpenTask} /> })),
          ];
          const openCount = dayTasks.filter((t) => !t.completed).length;
          const hasOverdue = dayTasks.some(isTaskOverdue);
          const inMonth = isSameMonth(day, cursor);
          const today = isToday(day);

          return (
            // a div, not a button: the chips inside are buttons of their own; the day number is the keyboard target
            <div
              key={day.toISOString()}
              onClick={() => onSelectDay(day)}
              className={cn(
                "group relative flex flex-col gap-1 p-1 sm:p-1.5 text-start min-w-0",
                "min-h-16 sm:min-h-20 lg:min-h-24",
                "border-b border-e border-border/60 nth-[7n]:border-e-0",
                "transition-colors hover:bg-accent/40 cursor-pointer",
                                isWeekend(day) && "bg-muted/20",
                !inMonth && "bg-muted/40",
                today && "bg-primary/5",
              )}
            >
              {/* Day number + open-task count */}
              <div className="flex items-center justify-center sm:justify-between gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectDay(day);
                  }}
                  aria-label={t("tasks.calendar.dayLabel", { date: format(day, "EEEE, MMMM d"), count: dayTasks.length })}
                  className={cn(
                    "inline-flex cursor-pointer items-center justify-center rounded-full text-[11px] sm:text-xs font-medium size-5 sm:size-6 tabular-nums",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    today
                      ? "bg-primary text-primary-foreground font-semibold"
                      : inMonth
                        ? "text-foreground"
                        : "text-muted-foreground/50",
                  )}
                >
                  {format(day, "d")}
                </button>
                {dayTasks.length > 0 && (
                  <span
                    className={cn(
                      "hidden sm:inline-flex items-center rounded-full px-1.5 h-4 text-[10px] font-medium tabular-nums",
                      hasOverdue
                        ? "bg-red-500/10 text-red-600 dark:text-red-400"
                        : openCount === 0
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "text-muted-foreground",
                    )}
                  >
                    {openCount === 0 ? <Check className="size-3" /> : openCount}
                  </span>
                )}
              </div>

              {/* Mobile: event dots, open-task count + per-task priority bar (details live in the day modal) */}
              {(dayTasks.length > 0 || dayEvents.length > 0) && (
                <div className={cn("sm:hidden mt-auto flex flex-col items-center gap-1", !inMonth && "opacity-50")}>
                  {dayEvents.length > 0 && (
                    <div className="flex gap-0.5">
                      {dayEvents.slice(0, 3).map((o) => (
                        <span key={`${o.id}-${o.occurrenceStart}`} className={cn("size-1.5 rounded-full", eventColor(o.color).solid)} />
                      ))}
                    </div>
                  )}
                  {dayTasks.length > 0 && (<>
                  <span
                    className={cn(
                      "inline-flex h-4 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums",
                      hasOverdue
                        ? "bg-red-500 text-white"
                        : openCount === 0
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : PRIORITY_STYLES[dayTasks[0].priority].badge, // sorted: first open task has the top priority
                    )}
                  >
                    {openCount === 0 ? <Check className="size-3" /> : openCount}
                  </span>
                  <div className="flex w-full max-w-8 gap-0.5">
                    {dayTasks.slice(0, 4).map((t) => (
                      <span
                        key={t.id}
                        className={cn(
                          "h-1 flex-1 rounded-full",
                          t.completed ? "bg-muted-foreground/25" : PRIORITY_STYLES[t.priority].dot,
                        )}
                      />
                    ))}
                  </div>
                  </>)}
                </div>
              )}

              {/* sm+: chips — 2 on sm/md, 3 on lg, then "+N more" */}
              <div className={cn("hidden sm:flex flex-col gap-0.5 min-w-0", !inMonth && "opacity-50")}>
                {chips.slice(0, 3).map((c, idx) => (
                  <div key={c.key} className={cn("min-w-0", idx === 2 && "hidden lg:block")}>
                    {c.node}
                  </div>
                ))}
                {chips.length > 2 && (
                  <span className="lg:hidden text-start text-[10px] font-medium text-muted-foreground ps-1 group-hover:text-foreground">
                    {t("tasks.calendar.more", { count: chips.length - 2 })}
                  </span>
                )}
                {chips.length > 3 && (
                  <span className="hidden lg:inline text-start text-[10px] font-medium text-muted-foreground ps-1 group-hover:text-foreground">
                    {t("tasks.calendar.more", { count: chips.length - 3 })}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
