import { addDays, format } from "date-fns";
import { CalendarCheck2, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import SectionCard from "@/components/shared/SectionCard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import LoadError from "@/features/dashboard/components/LoadError";
import RowSkeleton from "@/features/dashboard/components/RowSkeleton";
import type { LoadState } from "@/features/dashboard/hooks/useDashboardAgenda";
import { habitsOfToday } from "@/features/dashboard/utils/agenda";
import { FOCUS_RING } from "@/features/dashboard/utils/styles";
import { HabitCell } from "@/features/habits/components/HabitCell";
import { useToggleHabitEntry } from "@/features/habits/hooks/useHabits";
import { fromDayKey, getCellState, toDayKey } from "@/features/habits/lib/habitDate";
import type { HabitsResponse } from "@/features/habits/types/habit";

const MAX_ROWS = 8;
const GRID = "grid grid-cols-[minmax(0,1fr)_repeat(7,1.75rem)] items-center";

/** This week's habits as a grid, a tap per day: the only place on the dashboard that has them. */
export default function HabitsToday({ data, state, className }: { data: HabitsResponse | undefined; state: LoadState; className?: string }) {
  const { t } = useTranslation();
  const toggle = useToggleHabitEntry();
  const habits = habitsOfToday(data);
  const days = data ? Array.from({ length: 7 }, (_, i) => toDayKey(addDays(fromDayKey(data.rangeStart), i))) : [];
  const hidden = habits.length - MAX_ROWS;

  return (
    <SectionCard
      icon={<CalendarCheck2 className="size-4 text-muted-foreground" />}
      title={t("dashboard.habits.title")}
      action={habits.length > 0 && (
        <span aria-live="polite" className="text-xs tabular-nums text-muted-foreground">
          {t("dashboard.habits.progress", { done: habits.filter((h) => h.doneToday).length, total: habits.length })}
        </span>
      )}
      viewAllTo="/habits"
      className={className}
      contentClassName="pt-2 pb-3"
    >
      {state.loading ? (
        <RowSkeleton rows={4} className="h-7" />
      ) : state.failed ? (
        <LoadError onRetry={state.retry} />
      ) : !data || !habits.length ? (
        <div className="flex flex-wrap items-center gap-3 py-1">
          <p className="min-w-0 flex-1 basis-52 text-sm text-pretty text-muted-foreground">{t("dashboard.habits.empty")}</p>
          <Button size="sm" variant="outline" asChild><Link to="/habits"><Plus /> {t("dashboard.habits.create")}</Link></Button>
        </div>
      ) : (
        <>
          <div aria-hidden="true" className={cn(GRID, "h-5")}>
            <span />
            {days.map((key) => (
              <span key={key} className={cn("text-center text-[10px]", key === data.today ? "font-semibold text-foreground" : "text-muted-foreground")}>
                {format(fromDayKey(key), "EEEEE")}
              </span>
            ))}
          </div>
          <ul>
            {habits.slice(0, MAX_ROWS).map((habit) => {
              const done = new Set(habit.entries);
              return (
                <li key={habit.id} aria-label={habit.title} className={cn(GRID, "min-h-9 sm:min-h-7")}>
                  <span className="flex min-w-0 items-center gap-2 pe-2">
                    <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: habit.color }} />
                    <span title={habit.title} className="line-clamp-2 min-w-0 text-xs leading-4 break-words sm:line-clamp-1"><bdi>{habit.title}</bdi></span>
                  </span>
                  {days.map((key) => (
                    <span key={key} className="flex justify-center">
                      <HabitCell
                        dayKey={key}
                        state={getCellState(habit, key, data.today, done.has(key))}
                        color={habit.color}
                        habitId={habit.id}
                        isToday={key === data.today}
                        onToggle={(day) => toggle.mutate({ habitId: habit.id, date: day })}
                        // the whole column step and row is the target, not only the square
                        className={cn("size-4 rounded-[5px] after:absolute after:-inset-x-1.5 after:-inset-y-2.5 sm:size-4 sm:after:-inset-y-1.5", key === data.today && "ring-1 ring-offset-1")}
                      />
                    </span>
                  ))}
                </li>
              );
            })}
          </ul>
          {hidden > 0 && (
            <Link to="/habits" className={cn("inline-block rounded-md py-1 text-xs text-muted-foreground hover:text-foreground", FOCUS_RING)}>
              {t("dashboard.chips.more", { count: hidden })}
            </Link>
          )}
        </>
      )}
    </SectionCard>
  );
}
