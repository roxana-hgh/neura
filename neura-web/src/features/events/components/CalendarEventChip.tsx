import { isBefore, startOfDay } from "date-fns";
import { MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { eventColor } from "@/features/events/lib/eventColors";
import { formatClock, formatSpan } from "@/features/events/lib/eventTime";
import type { EventOccurrence } from "@/features/events/types/event";
import { cn } from "@/lib/utils";

interface Props {
  occurrence: EventOccurrence;
  /** The calendar day it's drawn on: an event that began earlier shows no start time there */
  day: Date;
  /** Opens the event's details; the click doesn't reach the day cell behind it */
  onOpen: (o: EventOccurrence) => void;
}

/** One-line event in a month cell or the time grid's all-day lane. */
export function CalendarEventChip({ occurrence: o, day, onOpen }: Props) {
  const start = new Date(o.occurrenceStart);
  const continued = isBefore(start, startOfDay(day));
  const time = o.allDay || continued ? null : formatClock(start).replace(":00", "");
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen(o);
      }}
      title={o.title}
      className={cn(
        "flex w-full min-w-0 cursor-pointer items-center rounded-md px-1.5 py-0.5 text-start text-[11px] font-medium leading-4 transition hover:brightness-95 dark:hover:brightness-125",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        eventColor(o.color).chip,
      )}
    >
      {time && <span className="me-1 shrink-0 tabular-nums opacity-75">{time}</span>}
      <span className="truncate" dir="auto">{o.title}</span>
    </button>
  );
}

/** Event block in the week agenda and the day overview; opens the event. */
export function CalendarEventCard({ occurrence: o, onOpen }: { occurrence: EventOccurrence; onOpen: (o: EventOccurrence) => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={() => onOpen(o)}
      className={cn(
        "relative block w-full cursor-pointer rounded-lg py-1.5 pe-2 ps-3 text-start transition hover:brightness-95 dark:hover:brightness-125",
        "before:absolute before:inset-y-1.5 before:start-1 before:w-0.5 before:rounded-full before:bg-current",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        eventColor(o.color).chip,
      )}
    >
      <p className="text-[11px] font-medium tabular-nums opacity-80">
        {o.allDay ? t("events.item.allDay") : formatSpan(new Date(o.occurrenceStart), new Date(o.occurrenceEnd), false)}
      </p>
      <p className="line-clamp-2 text-[13px] font-semibold leading-snug" dir="auto">{o.title}</p>
      {o.location && (
        <p className="mt-0.5 flex items-center gap-1 text-[11px] opacity-80">
          <MapPin className="size-3 shrink-0" /><span className="truncate" dir="auto">{o.location}</span>
        </p>
      )}
    </button>
  );
}
