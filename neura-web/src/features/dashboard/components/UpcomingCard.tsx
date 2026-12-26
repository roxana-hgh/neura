import { format } from "date-fns";
import { CalendarDays, CalendarRange, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import EmptyState from "@/components/shared/EmptyState";
import SectionCard from "@/components/shared/SectionCard";
import { cn } from "@/lib/utils";
import { FOCUS_RING } from "@/features/dashboard/utils/styles";
import { formatClock } from "@/features/events/lib/eventTime";
import { eventColor } from "@/features/events/lib/eventColors";
import type { EventOccurrence } from "@/features/events/types/event";
import type { Task } from "@/features/tasks/types/task";
import { PRIORITY_STYLES, relativeDayLabel } from "@/features/tasks/utils/calendar";
import { formatDueTime } from "@/lib/time";
import { isWholeDayOn, type UpcomingDay } from "@/features/dashboard/utils/agenda";

const MAX_DAYS = 4;
// tomorrow matters most; later days stay short so the card can't outgrow the one beside it
const MAX_TOMORROW = 3;
const MAX_LATER = 2;

const ROW = cn(
  "flex w-full items-center gap-2 rounded-md px-1.5 py-0.5 text-start text-[13px] leading-5 transition-colors hover:bg-muted/50 active:bg-muted",
  FOCUS_RING,
);

interface Props {
  days: UpcomingDay[];
  isLoading: boolean;
  onOpenTask: (task: Task) => void;
  onOpenEvent: (occurrence: EventOccurrence) => void;
  className?: string;
}

/** The coming week, one row per busy day: a date tile, then its events and tasks. */
export default function UpcomingCard({ days, isLoading, onOpenTask, onOpenEvent, className }: Props) {
  const { t } = useTranslation();

  return (
    <SectionCard
      icon={<CalendarRange className="size-4 text-muted-foreground" />}
      title={t("dashboard.upcoming.title")}
      viewAllTo="/calendar"
      className={cn("h-full", className)}
      contentClassName="flex flex-col"
    >
      {isLoading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse motion-reduce:animate-none rounded-lg bg-muted/60" />)}</div>
      ) : !days.length ? (
        <EmptyState compact className="flex-1" icon={CalendarDays} title={t("dashboard.upcoming.empty")} description={t("dashboard.upcoming.emptyHint")} />
      ) : (
        <div className="divide-y divide-border/60">
          {days.slice(0, MAX_DAYS).map(({ key, day, items }, i) => {
            const shown = items.slice(0, i === 0 ? MAX_TOMORROW : MAX_LATER);
            const more = items.length - shown.length;
            return (
              <div key={key} className="flex gap-3 py-2 first:pt-0 last:pb-0">
                <div className="flex w-12 shrink-0 flex-col items-center justify-center self-start rounded-lg bg-muted/60 py-1">
                  <span className="text-[10px] font-medium text-muted-foreground">{format(day, "EEE")}</span>
                  <span className="text-base font-semibold leading-none tabular-nums">{format(day, "d")}</span>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="flex items-center justify-between gap-2 px-1.5 text-xs text-muted-foreground">
                    <span className="font-medium">{relativeDayLabel(day)}</span>
                    {more > 0 && <span>{t("dashboard.upcoming.more", { count: more })}</span>}
                  </p>
                  <ul>
                    {shown.map((item) => (
                      <li key={item.key}>
                        {item.kind === "event" ? (
                          <button
                            type="button"
                            onClick={() => onOpenEvent(item.occurrence)}
                            className={ROW}
                          >
                            <span className={cn("h-3.5 w-1 shrink-0 rounded-full", eventColor(item.occurrence.color).solid)} />
                            <span className="min-w-0 flex-1 truncate" dir="auto">{item.occurrence.title}</span>
                            {item.occurrence.location && <MapPin className="size-3 shrink-0 text-muted-foreground" />}
                            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                              {isWholeDayOn(item.occurrence, day)
                                ? t("dashboard.upcoming.allDay")
                                : formatClock(new Date(item.occurrence.occurrenceStart))}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenTask(item.task)}
                            className={ROW}
                          >
                            <span className={cn("size-2 shrink-0 rounded-full", PRIORITY_STYLES[item.task.priority].dot)} />
                            <span className="min-w-0 flex-1 truncate" dir="auto">{item.task.title}</span>
                            {item.task.due_time && (
                              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{formatDueTime(item.task.due_time)}</span>
                            )}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}
