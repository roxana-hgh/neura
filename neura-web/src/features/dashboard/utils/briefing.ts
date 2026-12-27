import { differenceInMinutes, format, isSameDay } from "date-fns";
import i18n from "@/i18n/i18n";
import { formatClock } from "@/features/events/lib/eventTime";
import type { EventOccurrence } from "@/features/events/types/event";
import type { Goal } from "@/features/goals/types/goal";
import { dueDay } from "@/features/tasks/utils/dueDate";
import { formatDueTime } from "@/lib/time";
import type { Task } from "@/features/tasks/types/task";
import {
  eventsAhead, firstConflict, freeWindow, MAX_WAITING, type PriorityTask, type Timeline,
} from "@/features/dashboard/utils/agenda";

/**
 * What the Daily Briefing recommends. Plain rules over the user's own data, so it's there at once, works
 * without the AI, and never disagrees with the sections below. The AI only words the summary.
 */

// ── The next step ──────────────────────────────────────────────────────────

export type NextStep =
  | { kind: "event"; occurrence: EventOccurrence; live: boolean }
  | { kind: "task"; task: Task; item: PriorityTask }
  | { kind: "goal"; goal: Goal };

const SOON_MIN = 30;
/** Longer events ("conference", "travel") don't replace the next task for their whole length */
const LONG_EVENT_MIN = 180;

const needsAttention = (g: Goal) => g.status === "active" && (g.needsReview || g.pace === "behind");
const byUrgency = (a: Goal, b: Goal) => Number(b.needsReview) - Number(a.needsReview) || a.endDate.localeCompare(b.endDate);

/** An event that's on or about to start, else the first priority task, else a goal that needs a look. */
export function nextStep(timeline: Timeline, priorities: PriorityTask[], goals: Goal[], now: Date): NextStep | null {
  const event = eventsAhead(timeline, now).find((e) => differenceInMinutes(e.end, e.start) <= LONG_EVENT_MIN);
  if (event && differenceInMinutes(event.start, now) <= SOON_MIN) return { kind: "event", occurrence: event.occurrence, live: event.start <= now };
  if (priorities.length) return { kind: "task", task: priorities[0].task, item: priorities[0] };
  const goal = goals.filter(needsAttention).sort(byUrgency)[0];
  return goal ? { kind: "goal", goal } : null;
}

/** Why it's next, from the record itself. */
export function nextStepReason(step: NextStep, now: Date): string {
  const t = i18n.t;
  if (step.kind === "event") {
    const { occurrenceStart, occurrenceEnd } = step.occurrence;
    return step.live
      ? t("dashboard.next.eventLive", { time: formatClock(new Date(occurrenceEnd)) })
      : t("dashboard.next.eventSoon", { count: Math.max(1, differenceInMinutes(new Date(occurrenceStart), now)), time: formatClock(new Date(occurrenceStart)) });
  }
  if (step.kind === "goal") return step.goal.needsReview ? t("dashboard.next.goalReview") : t("dashboard.next.goalBehind");

  const { task, item } = step;
  const day = dueDay(task);
  const time = task.due_time && formatDueTime(task.due_time);
  const due =
    item.reason === "overdue"
      ? isSameDay(day!, now) ? t("dashboard.next.missedAt", { time }) : t("dashboard.next.overdue", { date: format(day!, "EEEE, MMMM d") })
      : item.reason === "today"
        ? time ? t("dashboard.next.dueAt", { time }) : t("dashboard.next.dueToday")
        : day ? t("dashboard.next.dueOn", { day: format(day, "EEEE") }) : t("dashboard.next.noDate");
  // "important" is only ever high priority: say it once
  const high = task.priority === "high" ? t("dashboard.next.high") : "";
  const goal = task.goal ? ` ${t("dashboard.next.goal", { goal: task.goal.title })}` : "";
  return `${due}${high}.${goal}`;
}

// ── More to know ───────────────────────────────────────────────────────────

/** `key` names what it's about, so a dismissed one stays away but a new one of its kind doesn't. */
export type Insight = { key: string } & (
  | { kind: "conflict"; events: [EventOccurrence, EventOccurrence] }
  | { kind: "goal"; goal: Goal; state: "review" | "behind" }
  | { kind: "waiting"; count: number }
  | { kind: "free"; start: Date; end: Date }
);

export const MAX_INSIGHTS = 2;

/** At most two, the most pressing first. Overdue tasks aren't here: Priority tasks has their one summary. */
export function insights(
  { timeline, waiting, goals, next, hasTasks, now }:
  { timeline: Timeline; waiting: number; goals: Goal[]; next: NextStep | null; hasTasks: boolean; now: Date },
  isDismissed: (key: string) => boolean,
): Insight[] {
  const day = format(now, "yyyy-MM-dd");
  const found: Insight[] = [];
  const events = firstConflict(timeline, now);
  if (events) found.push({ kind: "conflict", key: `conflict-${events.map((e) => e.id).join("-")}-${day}`, events });

  for (const goal of goals.filter(needsAttention).sort(byUrgency)) {
    if (next?.kind === "goal" && next.goal.id === goal.id) continue;
    const state = goal.needsReview ? "review" : "behind";
    found.push({ kind: "goal", key: `goal-${goal.id}-${state}`, goal, state });
  }
  if (waiting > MAX_WAITING) found.push({ kind: "waiting", key: `waiting-${day}`, count: waiting });

  const free = hasTasks ? freeWindow(timeline, now) : null;
  if (free) found.push({ kind: "free", key: `free-${day}`, ...free });

  // one goal at a time: the others are on the Goals page
  const firstGoal = found.find((i) => i.kind === "goal" && !isDismissed(i.key));
  return found.filter((i) => !isDismissed(i.key) && (i.kind !== "goal" || i === firstGoal)).slice(0, MAX_INSIGHTS);
}

// ── The summary without AI ─────────────────────────────────────────────────

/** One or two plain sentences about today, straight from the data. */
export function factSummary({ timeline, dueToday, now }: { timeline: Timeline; dueToday: number; now: Date }): string {
  const t = i18n.t;
  const ahead = eventsAhead(timeline, now);
  const upNext = ahead.find((e) => e.start > now);
  const calendar = upNext
    ? t("dashboard.facts.nextEvent", { title: upNext.occurrence.title, time: formatClock(upNext.start) })
    : ahead.length || timeline.allDay.length
      ? t("dashboard.facts.onNow", { title: (ahead[0]?.occurrence ?? timeline.allDay[0]).title })
      : timeline.items.some((i) => i.kind === "event")
        ? t("dashboard.facts.eventsOver")
        : t("dashboard.facts.noEvents");
  return `${calendar} ${dueToday ? t("dashboard.facts.due", { count: dueToday }) : t("dashboard.facts.nothingDue")}`;
}

/** Changes when today's open tasks or events do; tells a written summary from an outdated one. */
export function dayFingerprint(timeline: Timeline, priorities: PriorityTask[]): string {
  return [
    ...priorities.map((p) => `${p.task.id}:${p.task.due_date?.slice(0, 10)}${p.task.due_time ?? ""}`),
    ...[...timeline.allDay, ...timeline.items.flatMap((i) => (i.kind === "event" ? [i.occurrence] : []))].map((o) => `${o.id}:${o.occurrenceStart}-${o.occurrenceEnd}`),
  ].sort().join("|");
}
