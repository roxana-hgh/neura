import { useEffect, useMemo, useState } from "react";
import { isSameMonth, isWithinInterval } from "date-fns";
import type { Task } from "@/features/tasks/types/task";
import TaskDetail from "@/features/tasks/components/TaskDetail";
import { useCalendarTasks } from "@/features/tasks/hooks/useCalendarTasks";
import { useCalendarStore } from "@/features/tasks/stores/calendarStore";
import { useWeekStartsOn } from "@/hooks/useWeekStartsOn";
import { CalendarHeader } from "@/features/tasks/components/calendar/CalendarHeader";
import { CalendarMonthView } from "@/features/tasks/components/calendar/CalendarMonthView";
import { CalendarWeekView } from "@/features/tasks/components/calendar/CalendarWeekView";
import { CalendarDayView } from "@/features/tasks/components/calendar/CalendarDayView";
import { CalendarDaySheet } from "@/features/tasks/components/calendar/CalendarDaySheet";
import {
  dayKey,
  formatRangeTitle,
  getCalendarStats,
  getRangeDays,
  getVisibleRange,
  groupTasksByDay,
  shiftCursor,
} from "@/features/tasks/utils/calendar";
import { useLanguage } from "@/hooks/useLanguage";
import { EventFormDialog } from "@/features/events/components/EventFormDialog";
import { EventDetailsDialog } from "@/features/events/components/EventDetailsDialog";
import { useCalendarEvents } from "@/features/events/hooks/useEvents";
import { groupOccurrencesByDay } from "@/features/events/lib/eventTime";
import type { CalendarEvent, EventOccurrence } from "@/features/events/types/event";

// Ignore shortcuts while typing or while a dialog is open
function shouldIgnoreShortcut(e: KeyboardEvent): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey) return true;
  const el = e.target as HTMLElement | null;
  if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) {
    return true;
  }
  return !!document.querySelector('[role="dialog"]');
}

const VIEW_KEYS = { m: "month", w: "week", d: "day" } as const;

export function CalendarPage() {
  const { isRtl } = useLanguage();
  const view = useCalendarStore((s) => s.view);
  const setView = useCalendarStore((s) => s.setView);
  const [cursor, setCursor] = useState(() => new Date());
  const weekStartsOn = useWeekStartsOn();

  const range = useMemo(
    () => getVisibleRange(view, cursor, weekStartsOn),
    [view, cursor, weekStartsOn],
  );
  const days = useMemo(() => getRangeDays(range), [range]);
  const { data: tasks, isLoading, isFetching } = useCalendarTasks(range);
  const tasksByDay = useMemo(() => groupTasksByDay(tasks), [tasks]);

  const { data: occurrences } = useCalendarEvents(range);
  const eventsByDay = useMemo(() => groupOccurrencesByDay(occurrences ?? [], days), [occurrences, days]);

  // Overlays. Each keeps its subject after closing, so it doesn't empty while it animates out.
  const [dayOpen, setDayOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskId, setTaskId] = useState<Task["id"] | null>(null);
  // read from the live data, so edits made in the drawer show up in it
  const selectedTask = tasks.find((x) => x.id === taskId);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsOf, setDetailsOf] = useState<EventOccurrence | null>(null);
  const [eventForm, setEventForm] = useState<{ event: CalendarEvent | null; day?: Date; start?: Date }>({ event: null });
  const [eventFormOpen, setEventFormOpen] = useState(false);

  const selectDay = (day: Date) => {
    setSelectedDay(day);
    setDayOpen(true);
  };
  const openTask = (task: Task) => {
    setTaskId(task.id);
    setTaskOpen(true);
  };
  const openEvent = (o: EventOccurrence) => {
    setDetailsOf(o);
    setDetailsOpen(true);
  };
  const editEvent = (event: CalendarEvent) => {
    setDetailsOpen(false);
    setDayOpen(false);
    setEventForm({ event });
    setEventFormOpen(true);
  };
  const addEvent = (day: Date) => {
    setDayOpen(false);
    setEventForm({ event: null, day });
    setEventFormOpen(true);
  };
  const createEventAt = (start: Date) => {
    setEventForm({ event: null, day: start, start });
    setEventFormOpen(true);
  };
  const openDayView = (day: Date) => {
    setDayOpen(false);
    setCursor(day);
    setView("day");
  };

  // Stats cover the month in month view (not the padding days), else the visible week / day
  const inScope = (d: Date) => (view === "month" ? isSameMonth(d, cursor) : isWithinInterval(d, range));
  const stats = getCalendarStats(tasks.filter((x) => x.due_date && inScope(new Date(x.due_date))));
  const eventCount = (occurrences ?? []).filter((o) => inScope(new Date(o.occurrenceStart))).length;

  const goPrev = () => setCursor((c) => shiftCursor(view, c, -1));
  const goNext = () => setCursor((c) => shiftCursor(view, c, 1));
  const goToday = () => setCursor(new Date());

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreShortcut(e)) return;
      const key = e.key.toLowerCase();
      if (key in VIEW_KEYS) setView(VIEW_KEYS[key as keyof typeof VIEW_KEYS]);
      // in RTL the "previous" button sits on the right, so the arrows swap
      else if (e.key === "ArrowLeft") setCursor((c) => shiftCursor(view, c, isRtl ? 1 : -1));
      else if (e.key === "ArrowRight") setCursor((c) => shiftCursor(view, c, isRtl ? -1 : 1));
      else if (key === "t") setCursor(new Date());
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [view, setView, isRtl]);

  const shared = { tasksByDay, eventsByDay, onOpenTask: openTask, onOpenEvent: openEvent, onSelectDay: selectDay };

  return (
    <div className="p-3 sm:p-4 md:p-6 h-full flex flex-col gap-4 md:gap-5">
      <CalendarHeader
        title={formatRangeTitle(view, cursor, range)}
        view={view}
        stats={stats}
        eventCount={eventCount}
        isFetching={isFetching && !isLoading}
        onViewChange={setView}
        onPrev={goPrev}
        onNext={goNext}
        onToday={goToday}
      />

      {isLoading ? (
        <div className="flex-1 min-h-100 rounded-xl border border-border bg-card animate-pulse" />
      ) : view === "month" ? (
        <CalendarMonthView key={dayKey(range.start)} cursor={cursor} days={days} weekStartsOn={weekStartsOn} {...shared} />
      ) : view === "week" ? (
        <CalendarWeekView key={dayKey(range.start)} days={days} onAddEvent={addEvent} onCreateEvent={createEventAt} {...shared} />
      ) : (
        <CalendarDayView key={dayKey(range.start)} day={range.start} onAddEvent={addEvent} onCreateEvent={createEventAt} {...shared} />
      )}

      <CalendarDaySheet
        open={dayOpen}
        onOpenChange={setDayOpen}
        day={selectedDay}
        tasks={tasksByDay.get(dayKey(selectedDay)) ?? []}
        events={eventsByDay.get(dayKey(selectedDay)) ?? []}
        onOpenTask={openTask}
        onOpenEvent={openEvent}
        onAddEvent={addEvent}
        onOpenDayView={openDayView}
      />

      {selectedTask && <TaskDetail task={selectedTask} open={taskOpen} onOpenChange={setTaskOpen} />}

      <EventDetailsDialog open={detailsOpen} onOpenChange={setDetailsOpen} occurrence={detailsOf} onEdit={editEvent} />

      <EventFormDialog
        open={eventFormOpen}
        onOpenChange={setEventFormOpen}
        event={eventForm.event}
        defaults={{ day: eventForm.day, start: eventForm.start }}
      />
    </div>
  );
}
