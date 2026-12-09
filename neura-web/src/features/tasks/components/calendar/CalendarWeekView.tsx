import { format, isBefore, isToday, startOfToday } from "date-fns";
import { Plus } from "lucide-react";
import type { Task } from "@/features/tasks/types/task";
import { Button } from "@/components/ui/button";
import AddNewTask from "@/features/tasks/components/AddTask";
import { CalendarTimeGrid } from "@/features/tasks/components/calendar/CalendarTimeGrid";
import { CalendarWeekTaskCard } from "@/features/tasks/components/calendar/CalendarWeekTaskCard";
import { dayKey } from "@/features/tasks/utils/calendar";
import { CalendarEventCard } from "@/features/events/components/CalendarEventChip";
import type { EventOccurrence } from "@/features/events/types/event";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface Props {
  days: Date[];
  tasksByDay: Map<string, Task[]>;
  eventsByDay: Map<string, EventOccurrence[]>;
  onSelectDay: (day: Date) => void;
  onOpenTask: (task: Task) => void;
  onOpenEvent: (occurrence: EventOccurrence) => void;
  onAddEvent: (day: Date) => void;
  onCreateEvent: (start: Date) => void;
}

// md+: an hourly grid with seven columns. Phones: a stacked agenda, one card per day.
export function CalendarWeekView({ days, tasksByDay, eventsByDay, onSelectDay, onOpenTask, onOpenEvent, onAddEvent, onCreateEvent }: Props) {
  const { t } = useTranslation();
  return (
    <>
      <CalendarTimeGrid
        days={days}
        tasksByDay={tasksByDay}
        eventsByDay={eventsByDay}
        onOpenTask={onOpenTask}
        onOpenEvent={onOpenEvent}
        onSelectDay={onSelectDay}
        onCreateEvent={onCreateEvent}
        className="hidden min-h-120 md:flex"
      />

      <div className="flex flex-col gap-2 md:hidden">
        {days.map((day) => {
          const dayTasks = tasksByDay.get(dayKey(day)) ?? [];
          const dayEvents = eventsByDay.get(dayKey(day)) ?? [];
          const today = isToday(day);
          const past = isBefore(day, startOfToday());
          const done = dayTasks.filter((x) => x.completed).length;
          const empty = dayTasks.length === 0 && dayEvents.length === 0;

          return (
            <section
              key={day.toISOString()}
              aria-label={format(day, "EEEE, MMMM d")}
              className={cn("rounded-xl border border-border bg-card", today && "border-primary/50")}
            >
              <button
                type="button"
                onClick={() => onSelectDay(day)}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t-xl",
                  !empty && "border-b border-border/60",
                )}
              >
                <span className={cn("text-[11px] font-semibold uppercase tracking-wider", today ? "text-primary" : "text-muted-foreground")}>
                  {format(day, "EEE")}
                </span>
                <span
                  className={cn(
                    "inline-flex size-7 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
                    today ? "bg-primary text-primary-foreground" : past ? "text-muted-foreground" : "text-foreground",
                  )}
                >
                  {format(day, "d")}
                </span>
                <span className="ms-auto text-[11px] text-muted-foreground tabular-nums">
                  {[
                    dayEvents.length > 0 && t("events.calendar.events", { count: dayEvents.length }),
                    dayTasks.length > 0 && t("tasks.calendar.dayDone", { done, total: dayTasks.length }),
                  ].filter(Boolean).join(" · ") || t("tasks.calendar.nothingPlanned")}
                </span>
              </button>

              <div className="space-y-1.5 p-2">
                {dayEvents.map((o) => (
                  <CalendarEventCard key={`${o.id}-${o.occurrenceStart}`} occurrence={o} onOpen={onOpenEvent} />
                ))}
                {dayTasks.map((task) => (
                  <CalendarWeekTaskCard key={task.id} task={task} onOpen={onOpenTask} />
                ))}
                <div className="flex gap-1">
                  <AddNewTask
                    initialDueDate={day}
                    trigger={
                      <Button type="button" variant="ghost" size="sm" className="flex-1 text-muted-foreground">
                        <Plus /> {t("tasks.calendar.addTask")}
                      </Button>
                    }
                  />
                  <Button type="button" variant="ghost" size="sm" onClick={() => onAddEvent(day)} className="flex-1 text-muted-foreground">
                    <Plus /> {t("events.calendar.addEvent")}
                  </Button>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
