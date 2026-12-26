import { Flame, Sprout } from "lucide-react";
import { Link } from "react-router-dom";
import { addDays, format } from "date-fns";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import SectionCard from "@/components/shared/SectionCard";
import EmptyState from "@/components/shared/EmptyState";
import { useHabits, useToggleHabitEntry } from "@/features/habits/hooks/useHabits";
import { fromDayKey, getCellState, toDayKey } from "@/features/habits/lib/habitDate";
import { HabitCell } from "@/features/habits/components/HabitCell";
import { useTranslation } from "react-i18next";

/** As many as fit beside the goals card without making the row taller. */
const MAX_ROWS = 7;

function TrendBadge({ current, previous }: { current: number; previous: number }) {
  const { t } = useTranslation();
  const delta = current - previous;
  const isUp = delta >= 0;
  return (
    <span
      title={t("habits.card.vsLastWeek")}
      className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${isUp
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "bg-red-500/10 text-red-600 dark:text-red-400"
        }`}
    >
      {isUp ? "+" : ""}
      {delta}%
    </span>
  );
}

function HabitHeatmapCard({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { data, isPending } = useHabits("week", new Date());
  const toggleEntry = useToggleHabitEntry();

  const days = data
    ? Array.from({ length: 7 }, (_, i) => toDayKey(addDays(fromDayKey(data.rangeStart), i)))
    : [];

  const allActive = data?.habits.filter((h) => !h.isArchived) ?? [];
  const activeHabits = allActive.slice(0, MAX_ROWS);
  const overflowCount = allActive.length - activeHabits.length;

  return (
    <SectionCard
      icon={<Flame className="size-4 text-muted-foreground" />}
      title={t("habits.card.title")}
      action={data && <TrendBadge current={data.currentPercent} previous={data.previousPercent} />}
      viewAllTo="/habits"
      className={cn("h-full", className)}
    >
      {isPending ? (
        <div className="space-y-3 py-1">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-5 animate-pulse rounded bg-muted" />
          ))}
        </div>
      ) : activeHabits.length === 0 ? (
        <EmptyState
          compact
          icon={Sprout}
          title={t("habits.card.empty")}
          description={t("habits.card.emptyHint")}
          action={
            <Button asChild size="sm" variant="outline">
              <Link className="text-xs" to="/habits">{t("habits.card.create")}</Link>
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-2.5 mt-1">
          {/* day-of-week header row */}
          <div className="grid grid-cols-[1fr_repeat(7,1.5rem)] gap-1 items-center px-0.5">
            <span />
            {days.map((key) => (
              <span
                key={key}
                className={`text-[10px] text-center uppercase ${key === data!.today ? "text-primary font-semibold" : "text-muted-foreground"}`}
              >
                {format(fromDayKey(key), "EEEEE")}
              </span>
            ))}
          </div>

          {activeHabits.map((habit) => {
            const done = new Set(habit.entries);
            return (
              <div key={habit.id} className="grid grid-cols-[1fr_repeat(7,1.5rem)] gap-1 items-center px-0.5">
                <span className="text-xs font-medium truncate flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: habit.color }} />
                  <span className="truncate">{habit.title}</span>
                </span>
                {days.map((key) => (
                  <div key={key} className="flex justify-center">
                    <HabitCell
                      dayKey={key}
                      state={getCellState(habit, key, data!.today, done.has(key))}
                      color={habit.color}
                      habitId={habit.id}
                      isToday={key === data!.today}
                      onToggle={(k) => toggleEntry.mutate({ habitId: habit.id, date: k })}
                      className="size-5 sm:size-5 rounded-md ring-offset-1 after:absolute after:-inset-1"
                    />
                  </div>
                ))}
              </div>
            );
          })}

          {overflowCount > 0 && (
            <Link to="/habits" className="text-xs text-muted-foreground hover:text-foreground mt-1">
              {t("habits.card.more", { count: overflowCount })}
            </Link>
          )}
        </div>
      )}
    </SectionCard>
  );
}

export default HabitHeatmapCard;
