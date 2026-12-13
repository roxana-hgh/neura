import { CalendarClock, CalendarDays, CalendarRange, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { CalendarView } from "@/features/tasks/stores/calendarStore";
import { PRIORITY_STYLES, type CalendarStats } from "@/features/tasks/utils/calendar";
import { cn } from "@/lib/utils";
import FeatureMark from "@/components/shared/FeatureMark";
import { useTranslation } from "react-i18next";
import { useLanguage } from "@/hooks/useLanguage";

interface Props {
  title: string;
  view: CalendarView;
  stats: CalendarStats;
  /** Event occurrences in the same period as the stats */
  eventCount: number;
  isFetching: boolean;
  onViewChange: (view: CalendarView) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}

const VIEWS: { value: CalendarView; label: "tasks.calendar.month" | "tasks.calendar.week" | "tasks.calendar.day"; key: string; Icon: typeof CalendarDays }[] = [
  { value: "month", label: "tasks.calendar.month", key: "M", Icon: CalendarDays },
  { value: "week", label: "tasks.calendar.week", key: "W", Icon: CalendarRange },
  { value: "day", label: "tasks.calendar.day", key: "D", Icon: CalendarClock },
];

const NAV = {
  month: { prev: "tasks.calendar.previousMonth", next: "tasks.calendar.nextMonth" },
  week: { prev: "tasks.calendar.previousWeek", next: "tasks.calendar.nextWeek" },
  day: { prev: "tasks.calendar.previousDay", next: "tasks.calendar.nextDay" },
} as const;

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="ms-1.5 rounded border border-background/30 px-1 font-mono text-[10px]">
      {children}
    </kbd>
  );
}

export function CalendarHeader({
  title,
  view,
  stats,
  eventCount,
  isFetching,
  onViewChange,
  onPrev,
  onNext,
  onToday,
}: Props) {
  const { t } = useTranslation();
  const { isRtl } = useLanguage();
  const prevLabel = t(NAV[view].prev);
  const nextLabel = t(NAV[view].next);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between px-1">
      {/* Title + summary */}
      <div className="flex min-w-0 items-center gap-3">
        <FeatureMark />
        <div className="min-w-0">
        <h1
          className={cn(
            "text-lg md:text-2xl font-semibold tracking-tight text-foreground truncate transition-opacity mb-1!",
            isFetching && "opacity-70",
          )}
        >
          {title}
        </h1>
        <div className="mt-1! flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {eventCount > 0 && (
            <span className="tabular-nums">{t("events.calendar.events", { count: eventCount })}</span>
          )}
          <span className="tabular-nums">
            {t("tasks.count", { count: stats.total })}
          </span>
          <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
            {t("tasks.calendar.done", { count: stats.completed })}
          </span>
          {stats.overdue > 0 && (
            <span className="tabular-nums text-red-600 dark:text-red-400">
              {t("tasks.calendar.overdue", { count: stats.overdue })}
            </span>
          )}
          {/* Priority legend: own line on small screens, inline after the stats on lg */}
          <span className="inline-flex basis-full lg:basis-auto items-center gap-2.5 lg:border-s lg:border-border lg:ps-3">
            {Object.values(PRIORITY_STYLES).map((p) => (
              <span key={p.label} className="inline-flex items-center gap-1">
                <span className={cn("size-1.5 rounded-full", p.dot)} />
                {p.label}
              </span>
            ))}
          </span>
        </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={view}
          onValueChange={(v) => v && onViewChange(v as CalendarView)}
        >
          {VIEWS.map(({ value, label, key, Icon }) => (
            <Tooltip key={value}>
              <TooltipTrigger asChild>
                <ToggleGroupItem value={value} aria-label={t("tasks.calendar.viewLabel", { view: t(label) })} className="cursor-pointer px-2.5">
                  <Icon className="max-sm:hidden" />
                  <span className="text-xs">{t(label)}</span>
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent>
                {t("tasks.calendar.viewLabel", { view: t(label) })} <Kbd>{key}</Kbd>
              </TooltipContent>
            </Tooltip>
          ))}
        </ToggleGroup>

        <div className="ms-auto sm:ms-0 flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={onToday}>
                {t("tasks.calendar.today")}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {t("tasks.calendar.jumpToday")} <Kbd>T</Kbd>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon-sm" onClick={onPrev} aria-label={prevLabel}>
                <ChevronLeft className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {prevLabel} <Kbd>{isRtl ? "→" : "←"}</Kbd>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon-sm" onClick={onNext} aria-label={nextLabel}>
                <ChevronRight className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {nextLabel} <Kbd>{isRtl ? "←" : "→"}</Kbd>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}
