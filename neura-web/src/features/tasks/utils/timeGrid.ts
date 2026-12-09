import { addDays, differenceInMinutes, startOfDay } from "date-fns";
import type { Task } from "@/features/tasks/types/task";
import type { EventOccurrence } from "@/features/events/types/event";

/** Pixels per hour in the week / day time grid */
export const HOUR_HEIGHT = 48;
/** Room a timed task takes in the grid (it has a deadline, not a length) */
const TASK_MINUTES = 30;
/** Shortest block drawn, so a 5-minute event still has a readable title */
const MIN_VISUAL_MINUTES = 25;

export type GridItem =
  | { kind: "event"; key: string; start: number; end: number; occurrence: EventOccurrence }
  | { kind: "task"; key: string; start: number; end: number; task: Task };

export interface PlacedItem {
  item: GridItem;
  /** Column inside its overlap cluster, and how many columns the cluster has */
  col: number;
  cols: number;
}

/** "HH:mm" → minutes after midnight */
export const timeToMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

/** All-day events, and timed ones that run through the whole day (day 2 of a 3-day trip) */
export function coversWholeDay(o: EventOccurrence, day: Date): boolean {
  if (o.allDay) return true;
  const from = startOfDay(day);
  return new Date(o.occurrenceStart) <= from && new Date(o.occurrenceEnd) >= addDays(from, 1);
}

/** Timed events (clipped to the day) and tasks with a due time, in minutes after midnight */
export function timedItemsForDay(day: Date, tasks: Task[], events: EventOccurrence[]): GridItem[] {
  const from = startOfDay(day);
  const items: GridItem[] = [];
  for (const o of events) {
    if (coversWholeDay(o, day)) continue;
    const start = Math.max(0, differenceInMinutes(new Date(o.occurrenceStart), from));
    const end = Math.min(24 * 60, differenceInMinutes(new Date(o.occurrenceEnd), from));
    items.push({ kind: "event", key: `e-${o.id}-${o.occurrenceStart}`, start, end: Math.max(end, start), occurrence: o });
  }
  for (const task of tasks) {
    if (!task.due_time) continue;
    const start = timeToMinutes(task.due_time);
    items.push({ kind: "task", key: `t-${task.id}`, start, end: Math.min(24 * 60, start + TASK_MINUTES), task });
  }
  return items.sort((a, b) => a.start - b.start || b.end - a.end);
}

/**
 * Side-by-side layout for overlapping blocks: items that overlap (directly or
 * through a chain) form a cluster, and each gets the first free column in it.
 */
export function layoutItems(items: GridItem[]): PlacedItem[] {
  const out: PlacedItem[] = [];
  let cluster: { item: GridItem; col: number }[] = [];
  let colEnds: number[] = [];
  let clusterEnd = -1;

  const flush = () => {
    for (const c of cluster) out.push({ ...c, cols: colEnds.length });
    cluster = [];
    colEnds = [];
  };

  for (const item of items) {
    const end = Math.max(item.end, item.start + MIN_VISUAL_MINUTES);
    if (item.start >= clusterEnd) {
      flush();
      clusterEnd = -1;
    }
    let col = colEnds.findIndex((e) => e <= item.start);
    if (col === -1) {
      col = colEnds.length;
      colEnds.push(end);
    } else {
      colEnds[col] = end;
    }
    cluster.push({ item, col });
    clusterEnd = Math.max(clusterEnd, end);
  }
  flush();
  return out;
}

/** Block height in px for a span of minutes (never below the readable minimum) */
export const blockHeight = (start: number, end: number) =>
  (Math.max(end - start, MIN_VISUAL_MINUTES) / 60) * HOUR_HEIGHT;
