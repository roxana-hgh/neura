import { Fragment, type CSSProperties, type ReactNode } from "react";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { habitsToday, type Timeline, type TodaySummary } from "@/features/dashboard/utils/agenda";
import { TYPE } from "@/features/dashboard/utils/styles";
import NowNext from "@/features/dashboard/components/NowNext";
import DayRuler from "@/features/dashboard/components/DayRuler";
import HabitCheckIn from "@/features/dashboard/components/HabitCheckIn";
import IntentionsCard from "@/features/dashboard/components/IntentionsCard";
import type { HabitsResponse } from "@/features/habits/types/habit";
import type { EventOccurrence } from "@/features/events/types/event";
import type { Task } from "@/features/tasks/types/task";

interface Props {
  title: ReactNode;
  date: string;
  summary: TodaySummary;
  timeline: Timeline;
  now: Date;
  habits: HabitsResponse | undefined;
  loading: { tasks: boolean; agenda: boolean; habits: boolean };
  actions?: ReactNode;
  onOpenTask: (task: Task) => void;
  onOpenEvent: (occurrence: EventOccurrence) => void;
  className?: string;
}

const RING_SIZE = 120;
const RING_STROKE = 10;
const RADIUS = (RING_SIZE - RING_STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** The day's progress (today's tasks + habits) as a ring that fills in. */
function DayRing({ done, total, loading }: { done: number; total: number; loading: boolean }) {
  const { t } = useTranslation();
  const percent = total ? Math.round((done / total) * 100) : 0;
  const allDone = total > 0 && done === total;
  const offset = CIRCUMFERENCE * (1 - percent / 100);

  return (
    <div
      role="img"
      aria-label={t("dashboard.hero.ringAria", { percent })}
      className="relative size-20 shrink-0 sm:size-26"
    >
      <svg viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} className="size-full -rotate-90" aria-hidden="true">
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={RING_STROKE}
          className={cn("stroke-muted", loading && "animate-pulse motion-reduce:animate-none")}
        />
        {!loading && total > 0 && (
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            fill="none"
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
            style={{ "--ring-c": CIRCUMFERENCE } as CSSProperties}
            className="ring-fill stroke-primary transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
          />
        )}
      </svg>
      {!loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {allDone ? (
            <>
              <Check className="size-5 text-primary sm:size-6" strokeWidth={3} />
              <span className="mt-0.5 text-[10px] font-medium text-muted-foreground sm:text-[11px]">{t("dashboard.hero.ringDone")}</span>
            </>
          ) : total > 0 ? (
            <>
              <span className="text-lg font-semibold leading-none tracking-tight tabular-nums sm:text-2xl">
                {t("dashboard.hero.percent", { percent })}
              </span>
              <span className="mt-1 text-[10px] text-muted-foreground tabular-nums sm:text-[11px]">
                {t("dashboard.hero.ringLabel", { done, total })}
              </span>
            </>
          ) : (
            <span className="px-3 text-[10px] font-medium text-muted-foreground sm:text-[11px]">{t("dashboard.hero.ringEmpty")}</span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Today's focus: the greeting and the day in one line, the progress ring, what's on now or next,
 * the hours as a strip, then habit check-ins and "These days". One card, the top of the dashboard.
 */
export default function DashboardHero({
  title, date, summary, timeline, now, habits, loading, actions, onOpenTask, onOpenEvent, className,
}: Props) {
  const { t } = useTranslation();
  const tasksLeft = summary.tasksTotal - summary.tasksDone;
  const habitCount = habitsToday(habits);

  const parts: ReactNode[] = [];
  if (tasksLeft > 0) parts.push(t("dashboard.hero.tasksLeft", { count: tasksLeft }));
  if (summary.events > 0) parts.push(t("dashboard.hero.events", { count: summary.events }));
  if (summary.overdue > 0) {
    parts.push(<span className="font-medium text-destructive">{t("dashboard.hero.overdue", { count: summary.overdue })}</span>);
  }
  const line = parts.length
    ? parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden="true" className="text-muted-foreground/50"> · </span>}
          {part}
        </Fragment>
      ))
    : summary.tasksTotal > 0
      ? t("dashboard.hero.allDoneLine")
      : t("dashboard.hero.clear");

  return (
    <section
      aria-label={t("dashboard.today.title")}
      className={cn("flex min-w-0 flex-col rounded-xl border border-border bg-card", className)}
    >
      <div className="flex items-start justify-between gap-3 p-3.5 sm:gap-6 sm:p-5">
        <div className="min-w-0">
          <p className={TYPE.label}>{date}</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-balance sm:text-[1.75rem] sm:leading-tight">{title}</h1>
          {loading.tasks ? (
            <div className="mt-2.5 h-3.5 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          ) : (
            <p className="mt-1.5 text-[13px] text-muted-foreground sm:text-sm">{line}</p>
          )}
          {actions && <div className="mt-3 flex flex-wrap sm:mt-4 items-center gap-1.5">{actions}</div>}
        </div>
        <DayRing
          done={summary.tasksDone + habitCount.done}
          total={summary.tasksTotal + habitCount.total}
          loading={loading.tasks || loading.habits}
        />
      </div>

      <div className="space-y-2.5 px-3.5 pb-3 sm:space-y-3 sm:px-5 sm:pb-4">
        <NowNext timeline={timeline} now={now} isLoading={loading.agenda} onOpenTask={onOpenTask} onOpenEvent={onOpenEvent} />
        {loading.agenda ? (
          <div className="h-11 animate-pulse rounded-xl bg-muted/60 motion-reduce:animate-none" />
        ) : (
          <DayRuler timeline={timeline} now={now} />
        )}
      </div>

      <div className="mt-auto space-y-3 border-t border-border/70 px-3.5 py-3 sm:px-5 sm:py-3.5">
        {habits && <HabitCheckIn habits={habits} />}
        <IntentionsCard />
      </div>
    </section>
  );
}
