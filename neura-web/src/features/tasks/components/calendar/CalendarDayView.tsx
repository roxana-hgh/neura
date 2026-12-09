import { CalendarPlus, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import AddNewTask from "@/features/tasks/components/AddTask";
import { CalendarTimeGrid } from "@/features/tasks/components/calendar/CalendarTimeGrid";
import { DayOverview } from "@/features/tasks/components/calendar/DayOverview";
import type { Task } from "@/features/tasks/types/task";
import { dayKey } from "@/features/tasks/utils/calendar";
import type { EventOccurrence } from "@/features/events/types/event";

interface Props {
  day: Date;
  tasksByDay: Map<string, Task[]>;
  eventsByDay: Map<string, EventOccurrence[]>;
  onOpenTask: (task: Task) => void;
  onOpenEvent: (o: EventOccurrence) => void;
  onSelectDay: (day: Date) => void;
  onCreateEvent: (start: Date) => void;
  onAddEvent: (day: Date) => void;
}

/** One day: the hourly grid, with the day's overview beside it (lg+) or above it. */
export function CalendarDayView({ day, tasksByDay, eventsByDay, onOpenTask, onOpenEvent, onSelectDay, onCreateEvent, onAddEvent }: Props) {
  const { t } = useTranslation();
  const tasks = tasksByDay.get(dayKey(day)) ?? [];
  const events = eventsByDay.get(dayKey(day)) ?? [];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[minmax(0,1fr)]">
      <CalendarTimeGrid
        days={[day]}
        tasksByDay={tasksByDay}
        eventsByDay={eventsByDay}
        onOpenTask={onOpenTask}
        onOpenEvent={onOpenEvent}
        onSelectDay={onSelectDay}
        onCreateEvent={onCreateEvent}
        showDayHeader={false}
        laneLimit={4}
        className="order-2 h-[70svh] flex-none lg:order-1 lg:h-auto"
      />

      <aside className="order-1 flex shrink-0 flex-col rounded-xl border border-border bg-card shadow-xs lg:order-2 lg:min-h-0">
        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          <DayOverview day={day} tasks={tasks} events={events} onOpenTask={onOpenTask} onOpenEvent={onOpenEvent} />
        </div>
        <div className="flex gap-2 border-t border-border/70 p-3 [&>*]:flex-1">
          <AddNewTask
            initialDueDate={day}
            trigger={
              <Button type="button" size="sm" variant="outline">
                <Plus /> {t("tasks.calendar.task")}
              </Button>
            }
          />
          <Button type="button" size="sm" variant="outline" onClick={() => onAddEvent(day)}>
            <CalendarPlus /> {t("events.calendar.addEvent")}
          </Button>
        </div>
      </aside>
    </div>
  );
}
