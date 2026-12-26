import { format, setHours, startOfDay } from "date-fns";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { formatClock } from "@/features/events/lib/eventTime";
import { eventColor } from "@/features/events/lib/eventColors";
import { PRIORITY_STYLES } from "@/features/tasks/utils/calendar";
import type { Timeline } from "@/features/dashboard/utils/agenda";

const DAY_START = 7;
const DAY_END = 22;

/**
 * Today as one horizontal strip: events as blocks, deadlines and reminders as ticks, the elapsed part
 * shaded and a marker at "now". Read-only: the timeline below holds the same items as controls.
 */
export default function DayRuler({ timeline, now }: { timeline: Timeline; now: Date }) {
  const { t } = useTranslation();
  const { items } = timeline;
  // hours since today's midnight, clamped to today (an event may start yesterday or end tomorrow)
  const base = startOfDay(now).getTime();
  const hoursOf = (d: Date) => Math.min(24, Math.max(0, (d.getTime() - base) / 3_600_000));

  // 7 AM to 10 PM, stretched to fit anything earlier or later
  const from = Math.max(0, Math.min(DAY_START, ...items.map((i) => Math.floor(hoursOf(i.start)))));
  const to = Math.min(24, Math.max(DAY_END, ...items.map((i) => Math.ceil(hoursOf(i.kind === "event" ? i.end : i.start) + 0.01))));
  const span = to - from;
  const pos = (d: Date) => Math.min(100, Math.max(0, ((hoursOf(d) - from) / span) * 100));
  const nowPos = pos(now);

  const step = span > 15 ? 4 : 3;
  const labels: number[] = [];
  for (let h = Math.ceil(from / step) * step; h <= to; h += step) labels.push(h);

  return (
    <div aria-hidden className="select-none">
      <div className="relative h-9 sm:h-11 overflow-hidden rounded-xl bg-muted/60">
        {/* hour gridlines */}
        {labels.map((h) => (
          <span
            key={h}
            className="absolute inset-y-0 w-px bg-border/70"
            style={{ insetInlineStart: `${((h - from) / span) * 100}%` }}
          />
        ))}

        {/* what's already behind you */}
        <span className="absolute inset-y-0 start-0 bg-foreground/[0.04]" style={{ width: `${nowPos}%` }} />

        {items.map((item) => {
          const start = pos(item.start);
          if (item.kind === "event") {
            const end = pos(item.end);
            return (
              <span
                key={item.key}
                title={`${formatClock(item.start)}  ${item.occurrence.title}`}
                className={cn(
                  "absolute inset-y-1.5 min-w-1.5 rounded-md",
                  eventColor(item.occurrence.color).solid,
                  item.end <= now && "opacity-40",
                )}
                style={{ insetInlineStart: `${start}%`, width: `${Math.max(end - start, 0.6)}%` }}
              />
            );
          }
          const done = item.kind === "task" && item.task.completed;
          const tone = item.kind === "task" ? (done ? "bg-muted-foreground" : PRIORITY_STYLES[item.task.priority].dot) : "bg-amber-500";
          const title = item.kind === "task" ? item.task.title : item.reminder.title;
          return (
            <span
              key={item.key}
              title={`${formatClock(item.start)}  ${title}`}
              className={cn("absolute inset-y-3 w-1 -translate-x-1/2 rounded-full rtl:translate-x-1/2", tone, done && "opacity-40")}
              style={{ insetInlineStart: `${start}%` }}
            />
          );
        })}

        {/* now */}
        {nowPos > 0 && nowPos < 100 && (
          <span
            className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-destructive rtl:translate-x-1/2"
            style={{ insetInlineStart: `${nowPos}%` }}
          >
            <span className="absolute -top-px left-1/2 size-2 -translate-x-1/2 rounded-full bg-destructive" />
          </span>
        )}
      </div>

      <div className="relative mt-1.5 h-4 text-[11px] tabular-nums text-muted-foreground">
        {labels.map((h, i) => (
          <span
            key={h}
            className={cn(
              "absolute whitespace-nowrap -translate-x-1/2 rtl:translate-x-1/2",
              // keep the edge labels inside the strip
              i === 0 && h === from && "translate-x-0 rtl:translate-x-0",
              i === labels.length - 1 && h === to && "-translate-x-full rtl:translate-x-full",
              i % 2 === 1 && "max-sm:hidden",
            )}
            style={{ insetInlineStart: `${((h - from) / span) * 100}%` }}
          >
            {h === 24 ? t("dashboard.today.midnight") : format(setHours(startOfDay(now), h), "h a")}
          </span>
        ))}
      </div>
    </div>
  );
}
