import { addDays } from "date-fns";
import { runJsonCompletion } from "@/lib/groq";
import { prisma } from "@/lib/prisma";
import { buildUserProfile } from "@/modules/assistant/assistant.context";
import { BRIEFING_PROMPT, withCustomInstructions } from "@/modules/assistant/assistant.prompts";
import { toolContext, type ClientClock } from "@/modules/assistant/assistant.service";
import { clip, localDateTime, type ToolContext } from "@/modules/assistant/tools/tool.utils";
import { listOccurrences } from "@/modules/events/events.service";
import { listGoals } from "@/modules/goals/goals.service";
import { getHabitsOverview } from "@/modules/habits/habits.service";
import { keyToStoredDate, storedDateToKey } from "@/modules/habits/habits.utils";

/**
 * The dashboard's daily briefing: two or three sentences about today. The app decides what comes next
 * (a rule over the user's own priorities and dates); the model only words the day, from these facts.
 */

export interface BriefingRequest extends ClientClock {
  /** The task the dashboard recommends, so the text doesn't point somewhere else */
  nextTaskId?: string;
  language?: "en" | "fa";
}

const DAY_MS = 86_400_000;

/** "today", "tomorrow", "Friday", "3 days ago": small models get dates wrong, so they never see any. */
export function dayWord(key: string, todayKey: string) {
  const days = Math.round((keyToStoredDate(key).getTime() - keyToStoredDate(todayKey).getTime()) / DAY_MS);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  if (days < 0) return `${-days} days ago`;
  if (days < 7) return new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(keyToStoredDate(key));
  return `in ${days} days`;
}

/** "17:30" → "5:30 PM", as the English UI shows it; Persian text reads better with 24 hours. */
function clockWord(time: string, language?: string) {
  if (language === "fa") return time;
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

async function readDay({ userId, todayKey, timeZone }: ToolContext, { nextTaskId, language }: BriefingRequest) {
  const clock = (time: string) => clockWord(time, language);
  const now = new Date();
  const clockNow = localDateTime(now, timeZone).slice(11, 16);
  const today = keyToStoredDate(todayKey);
  const [tasks, occurrences, reminders, goals, habits] = await Promise.all([
    prisma.task.findMany({
      // what the dashboard shows: goal-only tasks stay on their goal
      where: { userId, completed: false, showInTasks: true, OR: [{ dueDate: { lt: addDays(today, 3) } }, ...(nextTaskId ? [{ id: nextTaskId }] : [])] },
      orderBy: { dueDate: "desc" },
      take: 60,
      select: { id: true, title: true, priority: true, dueDate: true, dueTime: true, goal: { select: { title: true } }, list: { select: { name: true } } },
    }),
    listOccurrences(userId, now, addDays(now, 1)),
    prisma.reminder.findMany({
      where: { userId, status: "active", origin: "manual", nextAt: { gte: now, lt: addDays(now, 1) } },
      orderBy: { nextAt: "asc" }, take: 5, select: { title: true, nextAt: true },
    }),
    listGoals(userId, false, todayKey),
    getHabitsOverview(userId, "week", todayKey, todayKey, 1),
  ]);

  const brief = (t: (typeof tasks)[number]) => ({
    title: clip(t.title, 100),
    // the lists are in order of importance; only "high" is worth saying
    highPriority: t.priority === "high" || undefined,
    due: t.dueDate ? dayWord(storedDateToKey(t.dueDate), todayKey) : undefined,
    by: t.dueTime ? clock(t.dueTime) : undefined,
    goal: t.goal?.title,
    list: t.list?.name,
  });
  const dueOn = (test: (key: string) => boolean) => tasks.filter((t) => t.dueDate && test(storedDateToKey(t.dueDate)));
  const dueToday = dueOn((k) => k === todayKey);
  const missed = (t: (typeof tasks)[number]) => storedDateToKey(t.dueDate!) < todayKey || (!!t.dueTime && t.dueTime < clockNow);
  const overdue = dueOn((k) => k <= todayKey).filter(missed);
  const rank = { high: 0, medium: 1, low: 2 } as Record<string, number>;
  const events = occurrences.filter((e) => localDateTime(e.occurrenceStart, e.allDay ? e.timeZone : timeZone).slice(0, 10) <= todayKey);
  const next = tasks.find((t) => t.id === nextTaskId);
  const activeHabits = habits.habits.filter((h) => !h.isArchived && h.startKey <= todayKey && (h.lastKey === null || h.lastKey >= todayKey));

  return {
    // not the time itself: small models turn it into an appointment
    partOfDay: clockNow < "12:00" ? "morning" : clockNow < "17:00" ? "afternoon" : "evening",
    recommendedNext: next && brief(next),
    dueToday: dueToday.filter((t) => !missed(t)).sort((a, b) => rank[a.priority] - rank[b.priority]).slice(0, 8).map(brief),
    overdue: overdue.sort((a, b) => rank[a.priority] - rank[b.priority]).slice(0, 4).map(brief),
    manyOverdue: overdue.length > 5 || undefined,
    dueSoon: dueOn((k) => k > todayKey).slice(0, 4).map(brief),
    eventsStillToday: events.slice(0, 8).map((e) => ({
      title: clip(e.title, 100),
      ...(e.allDay
        ? { allDay: true }
        : {
            start: clock(localDateTime(e.occurrenceStart, timeZone).slice(11, 16)),
            end: clock(localDateTime(e.occurrenceEnd, timeZone).slice(11, 16)),
            onNow: e.occurrenceStart <= now || undefined,
          }),
      location: e.location ?? undefined,
    })),
    reminders: reminders
      .map((r) => ({ title: clip(r.title, 80), at: localDateTime(r.nextAt, timeZone) }))
      .filter((r) => r.at.slice(0, 10) === todayKey)
      .map((r) => ({ ...r, at: clock(r.at.slice(11, 16)) })),
    habitsDone: activeHabits.filter((h) => h.doneToday).map((h) => clip(h.title, 60)),
    habitsOpen: activeHabits.filter((h) => !h.doneToday).map((h) => clip(h.title, 60)),
    goals: goals.filter((g) => g.status === "active").slice(0, 5).map((g) => ({
      title: clip(g.title, 80),
      progress: `${g.progress}%`,
      pace: g.pace ?? undefined,
      ends: dayWord(g.endDate, todayKey),
    })),
  };
}

const latinDigits = (text: string) => text.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));

/** Every number in the text also appears in the facts ("5 PM" is fine for 17:00). */
export function numbersHold(text: string, facts: string) {
  const known = new Set((latinDigits(facts).match(/\d+/g) ?? []).map(Number));
  return (latinDigits(text).match(/\d+/g) ?? []).map(Number).every((n) => known.has(n) || (n <= 12 && known.has(n + 12)) || (n === 12 && known.has(0)));
}

export async function briefDay(userId: string, request: BriefingRequest) {
  const ctx = toolContext(userId, request);
  const [profile, day] = await Promise.all([buildUserProfile(userId), readDay(ctx, request)]);
  const facts = JSON.stringify({ ...day, focusingOnTheseDays: profile?.intentions.map((i) => clip(i.title, 80)) });
  const answer: any = await runJsonCompletion({
    systemPrompt: withCustomInstructions(profile?.assistantInstructions, BRIEFING_PROMPT),
    userPrompt: `Write in ${request.language === "fa" ? "Persian (informal, warm)" : "English"}.\nFacts:\n${facts}`,
    maxTokens: 900,
  });
  const summary = typeof answer?.summary === "string" ? answer.summary.replace(/\s+/g, " ").trim() : "";
  if (!summary || summary.length > 600) throw new Error("The model returned no usable briefing");
  // an invented number would be shown as fact: the dashboard has its own wording to fall back to
  if (!numbersHold(summary, facts)) throw new Error("The briefing mentioned a number that isn't in the data");
  return { summary };
}
