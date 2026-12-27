import { useEffect, useMemo, useState } from "react";
import { addDays, endOfDay, format, parseISO, startOfDay } from "date-fns";
import { useTasks } from "@/features/tasks/hooks/useTasks";
import { useCalendarEvents } from "@/features/events/hooks/useEvents";
import { useReminders } from "@/features/reminders/hooks/useReminders";
import {
  buildTimeline, priorityTasks, shownPriorities, upcomingItems, UPCOMING_DAYS, waitingReminders,
} from "@/features/dashboard/utils/agenda";

/** The current time, ticking every minute (moves "now" and "in 20 min" along). */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** `failed` = nothing to show at all; after a failed refresh the last known data stays. */
export const stateOf = (q: { isPending: boolean; isError: boolean; data: unknown; refetch: () => unknown }) => ({
  loading: q.isPending,
  failed: q.isError && q.data === undefined,
  retry: () => void q.refetch(),
});

/** Everything the dashboard shows about today and the coming weeks, from one fetch per source. */
export function useDashboardAgenda() {
  const now = useNow();
  const todayKey = format(now, "yyyy-MM-dd");

  // keyed on the day, so the events query only changes at midnight
  const range = useMemo(() => {
    const day = parseISO(todayKey);
    return { start: startOfDay(day), end: endOfDay(addDays(day, UPCOMING_DAYS)) };
  }, [todayKey]);

  const tasksQuery = useTasks();
  const eventsQuery = useCalendarEvents(range);
  const remindersQuery = useReminders("upcoming");

  const agenda = useMemo(() => {
    const tasks = tasksQuery.data ?? [];
    const occurrences = eventsQuery.data ?? [];
    const reminders = remindersQuery.data ?? [];
    const timeline = buildTimeline(occurrences, tasks, now);
    const priorities = priorityTasks(tasks, now);
    const shown = shownPriorities(priorities);
    return {
      tasks,
      timeline,
      /** Every task that needs attention; `shown` is the few the dashboard lists */
      priorities,
      shown,
      upcoming: upcomingItems({ occurrences, tasks, reminders, timeline, shown, now }),
      waiting: waitingReminders(reminders, now).length,
    };
  }, [tasksQuery.data, eventsQuery.data, remindersQuery.data, now]);

  return {
    ...agenda,
    now,
    tasksState: stateOf(tasksQuery),
    eventsState: stateOf(eventsQuery),
    remindersState: stateOf(remindersQuery),
  };
}

export type DashboardAgenda = ReturnType<typeof useDashboardAgenda>;
export type LoadState = DashboardAgenda["tasksState"];
