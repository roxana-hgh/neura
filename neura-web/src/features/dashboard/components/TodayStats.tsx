import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck2, CalendarClock, CircleCheckBig, Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { PRESSABLE, TYPE } from "@/features/dashboard/utils/styles";
import { habitsToday, type Timeline, type TodaySummary } from "@/features/dashboard/utils/agenda";
import { formatClock } from "@/features/events/lib/eventTime";
import type { HabitsResponse } from "@/features/habits/types/habit";

interface Props {
  summary: TodaySummary;
  timeline: Timeline;
  now: Date;
  habits: HabitsResponse | undefined;
  loading: { tasks: boolean; agenda: boolean; habits: boolean };
  className?: string;
}

/** One number as a card tile: label, the figure (with its total), an optional bar, a hint. Links to its page. */
function Tile({
  to, icon, label, value, total, hint, tone, ratio, isLoading,
}: {
  to: string;
  icon: ReactNode;
  label: string;
  value: number;
  total?: number;
  hint: ReactNode;
  tone?: string;
  ratio?: number;
  isLoading: boolean;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "flex min-w-0 flex-col rounded-xl border border-border bg-card p-4 hover:border-foreground/15",
        PRESSABLE,
      )}
    >
      <span className={cn("flex items-center gap-1.5", TYPE.label)}>
        {icon}
        <span className="truncate">{label}</span>
      </span>
      {isLoading ? (
        <span className="mt-3 block h-6 w-10 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
      ) : (
        <span className={cn("mt-3", TYPE.figure, tone)}>
          {value}
          {total !== undefined && total > 0 && (
            <span className="ms-0.5 text-sm font-medium tracking-normal text-muted-foreground">/{total}</span>
          )}
        </span>
      )}
      {/* every tile keeps the bar's room so the figures and hints line up across the row */}
      <span className={cn("mt-2.5 block h-1 overflow-hidden rounded-full bg-muted", ratio === undefined && "invisible")}>
        {ratio !== undefined && (
          <span
            className="block h-full w-full rounded-full bg-primary transition-transform duration-500 motion-reduce:transition-none ltr:origin-left rtl:origin-right"
            style={{ transform: `scaleX(${ratio})` }}
          />
        )}
      </span>
      <span className={cn("mt-2 truncate", TYPE.meta)}>{hint}</span>
    </Link>
  );
}

/** The day's four numbers as one row of tiles: due today, overdue, events, habits. */
export default function TodayStats({ summary, timeline, now, habits, loading, className }: Props) {
  const { t } = useTranslation();
  const habitCount = habitsToday(habits);
  const tasksLeft = summary.tasksTotal - summary.tasksDone;
  const nextEvent = timeline.items.find((i) => i.kind === "event" && i.start > now);

  return (
    <div className={cn("grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4", className)}>
      <Tile
        to="/tasks"
        icon={<CircleCheckBig className="size-3.5" />}
        isLoading={loading.tasks}
        label={t("dashboard.stats.dueToday")}
        value={tasksLeft}
        total={summary.tasksTotal}
        ratio={summary.tasksTotal ? summary.tasksDone / summary.tasksTotal : 0}
        hint={tasksLeft ? t("dashboard.stats.dueTodayHint") : t("dashboard.stats.nothingDue")}
      />
      <Tile
        to="/tasks"
        icon={<Clock className="size-3.5" />}
        isLoading={loading.tasks}
        label={t("dashboard.stats.overdue")}
        value={summary.overdue}
        tone={summary.overdue ? "text-destructive" : undefined}
        hint={summary.overdue ? t("dashboard.stats.overdueHint") : t("dashboard.stats.onTrack")}
      />
      <Tile
        to="/calendar"
        icon={<CalendarClock className="size-3.5" />}
        isLoading={loading.agenda}
        label={t("dashboard.stats.eventsToday")}
        value={summary.events}
        hint={
          nextEvent
            ? t("dashboard.stats.nextEventAt", { time: formatClock(nextEvent.start) })
            : summary.events
              ? t("dashboard.stats.eventsLater")
              : t("dashboard.stats.noEvents")
        }
      />
      <Tile
        to="/habits"
        icon={<CalendarCheck2 className="size-3.5" />}
        isLoading={loading.habits}
        label={t("dashboard.stats.habitsToday")}
        value={habitCount.done}
        total={habitCount.total}
        ratio={habitCount.total ? habitCount.done / habitCount.total : 0}
        hint={
          habitCount.total > 0 && habitCount.done === habitCount.total
            ? t("dashboard.stats.allDone")
            : t("dashboard.stats.checkedIn")
        }
      />
    </div>
  );
}
