import { useEffect, useMemo, useState } from "react";
import { addDays, endOfDay, format, parseISO, startOfDay } from "date-fns";
import { useTasks } from "@/features/tasks/hooks/useTasks";
import { useCalendarEvents } from "@/features/events/hooks/useEvents";
import { useReminders } from "@/features/reminders/hooks/useReminders";
import {
  buildTimeline, lifeItems, priorityTasks, todaySummary, upcomingDays, UPCOMING_DAYS,
} from "@/features/dashboard/utils/agenda";

/** The current time, ticking every minute (moves the "now" line and "in 20 min" labels). */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Everything the dashboard shows about today and the coming days, from one fetch per source. */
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

  const tasks = useMemo(() => tasksQuery.data ?? [], [tasksQuery.data]);
  const occurrences = useMemo(() => eventsQuery.data ?? [], [eventsQuery.data]);
  const reminders = useMemo(() => remindersQuery.data ?? [], [remindersQuery.data]);

  return useMemo(() => {
    const timeline = buildTimeline(occurrences, tasks, reminders, now);
    return {
      now,
      tasks,
      timeline,
      summary: todaySummary(tasks, timeline, now),
      priority: priorityTasks(tasks, now),
      upcoming: upcomingDays(occurrences, tasks, now),
      life: lifeItems(tasks, reminders, now),
      loading: {
        tasks: tasksQuery.isPending,
        events: eventsQuery.isPending,
        reminders: remindersQuery.isPending,
      },
    };
  }, [occurrences, tasks, reminders, now, tasksQuery.isPending, eventsQuery.isPending, remindersQuery.isPending]);
}

export type DashboardAgenda = ReturnType<typeof useDashboardAgenda>;
