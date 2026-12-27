import { prisma } from "@/lib/prisma";
import { startOfDay, addDays, subDays } from "date-fns";
import { currentStreak, groupEntriesByHabit, keyToStoredDate } from "@/modules/habits/habits.utils";
import { listGoals } from "@/modules/goals/goals.service";
import { listOccurrences } from "@/modules/events/events.service";
import { clip, localDateTime } from "@/modules/assistant/tools/tool.utils";

// Snapshots of the user's data that are embedded in the assistant prompt.

const MAX_WEEK_TASKS = 15;
const MAX_OVERDUE_TASKS = 6;

/** Today's tasks, the rest of the week and the latest overdue ones, with real ids. Days are the user's. */
export async function buildTaskContext(userId: string, todayKey: string) {
  const today = keyToStoredDate(todayKey);
  const tomorrow = new Date(today.getTime() + 86_400_000);
  const select = { id: true, title: true, priority: true, completed: true, dueDate: true, dueTime: true };

  const [todayTasks, weekTasks, overdueTasks] = await Promise.all([
    prisma.task.findMany({ where: { userId, dueDate: { gte: today, lt: tomorrow } }, orderBy: { priority: "desc" }, select }),
    prisma.task.findMany({
      where: { userId, dueDate: { gte: tomorrow, lt: addDays(today, 8) }, completed: false },
      orderBy: { dueDate: "asc" },
      take: MAX_WEEK_TASKS,
      select,
    }),
    prisma.task.findMany({
      where: { userId, dueDate: { lt: today }, completed: false },
      orderBy: { dueDate: "desc" },
      take: MAX_OVERDUE_TASKS,
      select,
    }),
  ]);

  // short on purpose: this is sent with every request
  const brief = (t: (typeof todayTasks)[number]) => ({
    id: t.id,
    title: t.title,
    priority: t.priority,
    dueDate: t.dueDate!.toISOString().slice(0, 10),
    dueTime: t.dueTime ?? undefined,
    completed: t.completed || undefined,
  });
  return { today: todayTasks.map(brief), restOfWeek: weekTasks.map(brief), overdue: overdueTasks.map(brief) };
}

export async function buildHabitContext(userId: string) {
  const now = new Date();

  const activeHabits = await prisma.habit.findMany({
    where: { userId, isArchived: false },
    orderBy: { createdAt: "asc" },
    select: { id: true, title: true, durationDays: true },
  });

  if (activeHabits.length === 0) return { habits: [] };

  const habitIds = activeHabits.map((h) => h.id);
  // 60-day lookback is plenty for a meaningful streak without pulling full history
  const lookback = subDays(startOfDay(now), 60);
  const entries = await prisma.habitEntry.findMany({
    where: { habitId: { in: habitIds }, date: { gte: lookback } },
    select: { habitId: true, date: true },
  });

  const entriesByHabit = groupEntriesByHabit(entries);

  const habits = activeHabits.map((h) => {
    const { doneToday, streak } = currentStreak(entriesByHabit.get(h.id) ?? new Set(), now);

    return {
      id: h.id,
      title: h.title,
      doneToday,
      currentStreak: streak,
      durationDays: h.durationDays,
    };
  });

  return { habits };
}

export async function buildUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true, age: true, job: true, gender: true, assistantInstructions: true,
      intentions: { select: { title: true }, orderBy: { createdAt: "asc" } },
    },
  });
  return user;
}

/**
 * A small view of the rest of the app, so the assistant notices what's going on without a tool
 * call. It's sent with every request, so it stays short and leaves out anything that's empty.
 */
export async function buildWorkspaceContext(userId: string, todayKey: string, timeZone: string) {
  const now = new Date();
  const [overdueTasks, goals, reminders, overdueReminders, inboxCount, inbox, noteCount, focus, events, shoppingLists] = await Promise.all([
    prisma.task.count({
      where: { userId, completed: false, dueDate: { lt: keyToStoredDate(todayKey) } },
    }),
    listGoals(userId, false, todayKey),
    prisma.reminder.findMany({
      where: { userId, status: "active" },
      orderBy: { nextAt: "asc" },
      take: 4,
      select: { id: true, title: true, nextAt: true },
    }),
    prisma.reminder.count({ where: { userId, status: "active", nextAt: { lte: now } } }),
    prisma.brainstorm.count({ where: { userId, status: "inbox" } }),
    prisma.brainstorm.findMany({
      where: { userId, status: "inbox" },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { content: true },
    }),
    prisma.note.count({ where: { userId } }),
    prisma.focusSession.aggregate({
      where: { userId, startTime: { gte: subDays(now, 7) } },
      _sum: { duration: true },
    }),
    listOccurrences(userId, now, addDays(now, 7)),
    prisma.shoppingList.findMany({
      where: { userId },
      orderBy: { position: "asc" },
      take: 6,
      select: { id: true, name: true, _count: { select: { items: { where: { checked: false } } } } },
    }),
  ]);

  const openGoals = goals.filter((g) => g.status === "active" || g.status === "paused");

  return {
    overdueTasks,
    goals: openGoals.slice(0, 6).map((g) => ({
      id: g.id,
      title: g.title,
      progress: g.progress,
      pace: g.pace,
      needsReview: g.needsReview || undefined,
      paused: g.status === "paused" || undefined,
      endDate: g.endDate,
    })),
    moreGoals: Math.max(openGoals.length - 6, 0) || undefined,
    reminders: { overdue: overdueReminders, next: reminders.map((r) => ({ id: r.id, title: r.title, at: localDateTime(r.nextAt, timeZone) })) },
    ...(events.length > 0 && {
      eventsNext7Days: events.slice(0, 8).map((e) => ({
        id: e.id,
        title: e.title,
        start: localDateTime(e.occurrenceStart, e.timeZone).slice(0, e.allDay ? 10 : 16),
        end: e.allDay ? undefined : localDateTime(e.occurrenceEnd, e.timeZone).slice(11),
        location: e.location ?? undefined,
      })),
    }),
    brainstormInbox: { count: inboxCount, latest: inbox.map((b) => clip(b.content.split("\n")[0], 60)) },
    ...(shoppingLists.length > 0 && {
      shoppingLists: shoppingLists.map((l) => ({ id: l.id, name: l.name, toBuy: l._count.items })),
    }),
    notes: noteCount,
    focusMinutesLast7Days: Math.round((focus._sum.duration ?? 0) / 60),
  };
}