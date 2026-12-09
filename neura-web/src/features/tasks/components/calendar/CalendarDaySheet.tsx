import { format } from "date-fns";
import { CalendarClock, CalendarPlus, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import ResponsiveModal, { ModalBody, ModalFooter } from "@/components/shared/ResponsiveModal";
import { Button } from "@/components/ui/button";
import AddNewTask from "@/features/tasks/components/AddTask";
import { DayOverview } from "@/features/tasks/components/calendar/DayOverview";
import type { Task } from "@/features/tasks/types/task";
import type { EventOccurrence } from "@/features/events/types/event";
import { relativeDayLabel } from "@/features/tasks/utils/calendar";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  day: Date;
  tasks: Task[];
  events: EventOccurrence[];
  onOpenTask: (task: Task) => void;
  onOpenEvent: (o: EventOccurrence) => void;
  onAddEvent: (day: Date) => void;
  onOpenDayView: (day: Date) => void;
}

/** Opens when a day is clicked: the day's overview, plus add task / event and a jump to the day view. */
export function CalendarDaySheet({ open, onOpenChange, day, tasks, events, onOpenTask, onOpenEvent, onAddEvent, onOpenDayView }: Props) {
  const { t } = useTranslation();
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      variant="drawer"
      mobileHeight="tall"
      description={t("tasks.calendar.dayDescription")}
      title={
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">{relativeDayLabel(day)}</p>
          <p className="text-lg font-semibold leading-tight">{format(day, "EEEE, MMMM d")}</p>
        </div>
      }
    >
      <ModalBody>
        <DayOverview day={day} tasks={tasks} events={events} onOpenTask={onOpenTask} onOpenEvent={onOpenEvent} />
      </ModalBody>
      <ModalFooter className="flex items-center gap-2">
        <Button type="button" variant="ghost" size="sm" className="me-auto" onClick={() => onOpenDayView(day)}>
          <CalendarClock /> {t("tasks.calendar.openDayView")}
        </Button>
        <AddNewTask
          initialDueDate={day}
          trigger={
            <Button type="button" size="sm" variant="outline">
              <Plus /> {t("tasks.calendar.task")}
            </Button>
          }
        />
        <Button type="button" size="sm" onClick={() => onAddEvent(day)}>
          <CalendarPlus /> {t("events.calendar.addEvent")}
        </Button>
      </ModalFooter>
    </ResponsiveModal>
  );
}
