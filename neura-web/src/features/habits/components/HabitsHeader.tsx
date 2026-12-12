import { ChevronLeft, ChevronRight, ListChecks, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { HabitView } from "@/features/habits/types/habit";
import { cn } from "@/lib/utils";
import FeatureMark from "@/components/shared/FeatureMark";
import { useTranslation } from "react-i18next";
import { useLanguage } from "@/hooks/useLanguage";

const VIEWS: { value: HabitView; label: "habits.header.week" | "habits.header.month" | "habits.header.year" | "habits.header.all"; key: string }[] = [
  { value: "week", label: "habits.header.week", key: "W" },
  { value: "month", label: "habits.header.month", key: "M" },
  { value: "year", label: "habits.header.year", key: "Y" },
  { value: "all", label: "habits.header.all", key: "A" },
];

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="ms-1.5 rounded border border-background/30 px-1 font-mono text-[10px]">{children}</kbd>;
}

interface HabitsHeaderProps {
  title: string;
  view: HabitView;
  isFetching: boolean;
  isCurrentPeriod: boolean;
  onViewChange: (view: HabitView) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onManage: () => void;
  onCreate: () => void;
}

export function HabitsHeader({
  title, view, isFetching, isCurrentPeriod, onViewChange, onPrev, onNext, onToday, onManage, onCreate,
}: HabitsHeaderProps) {
  const { t } = useTranslation();
  const { isRtl } = useLanguage();
  const PREV = { week: "habits.header.previousWeek", month: "habits.header.previousMonth", year: "habits.header.previousYear" } as const;
  const NEXT = { week: "habits.header.nextWeek", month: "habits.header.nextMonth", year: "habits.header.nextYear" } as const;
  const prevLabel = view === "all" ? "" : t(PREV[view]);
  const nextLabel = view === "all" ? "" : t(NEXT[view]);
  return (
    <div className="flex flex-col gap-3 px-1 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <FeatureMark />
          <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("habits.eyebrow")}</p>
          <h1
            className={cn(
              "truncate text-lg font-semibold tracking-tight md:text-2xl transition-opacity",
              isFetching && "opacity-60",
            )}
          >
            {title}
          </h1>
          </div>
        </div>
        {/* mobile actions */}
        <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
          <Button variant="outline" size="icon-sm" onClick={onManage} aria-label={t("habits.header.manage")}>
            <ListChecks className="size-4" />
          </Button>

          <Button type="button" onClick={onCreate} size="sm">
            <Plus /> {t("habits.header.new")}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={view}
          onValueChange={(v) => v && onViewChange(v as HabitView)}
        >
          {VIEWS.map(({ value, label, key }) => (
            <Tooltip key={value}>
              <TooltipTrigger asChild>
                <ToggleGroupItem value={value} aria-label={t("habits.header.viewLabel", { view: t(label) })} className="cursor-pointer px-2.5 text-xs">
                  {t(label)}
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent>
                {t("habits.header.viewLabel", { view: t(label) })} <Kbd>{key}</Kbd>
              </TooltipContent>
            </Tooltip>
          ))}
        </ToggleGroup>

        {view !== "all" && (
          <div className="ms-auto flex items-center gap-1 lg:ms-0">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="sm" onClick={onToday} disabled={isCurrentPeriod}>
                  {t("habits.header.today")}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {t("habits.header.jumpToday")} <Kbd>T</Kbd>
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
        )}

        {/* desktop actions */}
        <div className="hidden items-center gap-1.5 lg:ms-2 lg:flex">
          <Button variant="outline" size="sm" onClick={onManage}>
            <ListChecks className="size-3.5" />  <span className="text-xs">{t("habits.header.manageShort")}</span>
          </Button>

          <Button type="button" onClick={onCreate} size="sm">
            <Plus /> {t("habits.header.newHabit")}
          </Button>
        </div>
      </div>
    </div>
  );
}
