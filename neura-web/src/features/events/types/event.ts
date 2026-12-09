import type { colors } from "@/types/color";

export type EventRepeat = "none" | "daily" | "weekly" | "monthly" | "yearly";
export type EventView = "upcoming" | "past";

/** An event (a whole series when it repeats). Date-times are ISO strings (UTC). */
export interface CalendarEvent {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  color: colors;
  allDay: boolean;
  /** First occurrence; all-day: local midnight of the first day */
  startAt: string;
  /** End of the first occurrence (exclusive); all-day: local midnight after the last day */
  endAt: string;
  timeZone: string;
  repeat: EventRepeat;
  interval: number;
  weekdays: number[]; // 0 = Sunday … 6 = Saturday
  repeatUntil: string | null;
  /** Push this many minutes before each occurrence; null = no reminder */
  remindMinutes: number | null;
  /** GET /events only: the occurrence that is on now or comes next (null once it's over) */
  nextStart?: string | null;
  nextEnd?: string | null;
}

/** One occurrence from GET /events/calendar. */
export interface EventOccurrence extends CalendarEvent {
  occurrenceStart: string;
  occurrenceEnd: string;
}

/** Body of POST /events and PATCH /events/:id (snake_case, as the API expects). */
export interface EventInput {
  title?: string;
  description?: string | null;
  location?: string | null;
  color?: colors;
  all_day?: boolean;
  start_at?: string;
  end_at?: string;
  time_zone?: string;
  repeat?: EventRepeat;
  interval?: number;
  weekdays?: number[];
  repeat_until?: string | null;
  remind_minutes?: number | null;
}
