import { Fragment, type CSSProperties, type ReactNode } from "react";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import type { TodaySummary } from "@/features/dashboard/utils/agenda";

interface Props {
  title: ReactNode;
  date: string;
  summary: TodaySummary;
  habits: { done: number; total: number };
  loading: { tasks: boolean; habits: boolean };
  actions?: ReactNode;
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

/** Top of the dashboard, no card: greeting, the day in one line, the day's progress ring, the main actions. */
export default function DashboardHero({ title, date, summary, habits, loading, actions }: Props) {
  const { t } = useTranslation();
  const tasksLeft = summary.tasksTotal - summary.tasksDone;

  const parts: ReactNode[] = [];
  if (tasksLeft > 0) parts.push(t("dashboard.hero.tasksLeft", { count: tasksLeft }));
  if (summary.events > 0) parts.push(t("dashboard.hero.events", { count: summary.events }));
  if (summary.overdue > 0) {
    parts.push(<span className="text-destructive">{t("dashboard.hero.overdue", { count: summary.overdue })}</span>);
  }
  const line = parts.length
    ? parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          {part}
        </Fragment>
      ))
    : summary.tasksTotal > 0
      ? t("dashboard.hero.allDoneLine")
      : t("dashboard.hero.clear");

  return (
    <section className="flex items-center justify-between gap-4 px-1 py-1 sm:gap-8">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground sm:text-sm">{date}</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-balance sm:text-[1.75rem] sm:leading-tight">{title}</h1>
        {loading.tasks ? (
          <div className="mt-2.5 h-3.5 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        ) : (
          <p className="mt-1.5 text-sm text-muted-foreground">{line}</p>
        )}
        {actions && <div className="mt-4 flex flex-wrap items-center gap-1.5">{actions}</div>}
      </div>
      <DayRing
        done={summary.tasksDone + habits.done}
        total={summary.tasksTotal + habits.total}
        loading={loading.tasks || loading.habits}
      />
    </section>
  );
}
