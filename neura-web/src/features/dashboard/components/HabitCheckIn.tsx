import { useState, type CSSProperties } from "react";
import { CalendarCheck2, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { CHIP_ROW, CHIP_ROW_LABEL } from "@/features/dashboard/utils/styles";
import type { HabitsResponse } from "@/features/habits/types/habit";
import { useHabitTogglePending, useToggleHabitEntry } from "@/features/habits/hooks/useHabits";
import { useSlowFlag } from "@/hooks/useSlowFlag";

type Habit = HabitsResponse["habits"][number];

/** One habit as a pill: tap to check in. Pops when checked, a ring spins round it if the save is slow. */
function CheckInChip({ habit, today, onToggle }: { habit: Habit; today: string; onToggle: () => void }) {
  const [pop, setPop] = useState(false);
  const slow = useSlowFlag(useHabitTogglePending(habit.id, today));
  const done = habit.doneToday;

  return (
    <button
      type="button"
      aria-pressed={done}
      aria-busy={slow || undefined}
      onClick={() => {
        setPop(!done);
        onToggle();
      }}
      style={{ "--habit": habit.color } as CSSProperties}
      className={cn(
        "habit-tint inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border ps-2 pe-3 text-sm",
        "outline-none transition-[background-color,border-color,transform] duration-150 focus-visible:ring-[3px] focus-visible:ring-ring/40",
        "active:scale-[0.96] motion-reduce:active:scale-100",
        done
          ? "border-transparent bg-foreground/[0.07] text-foreground"
          : "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground",
      )}
    >
      <span
        className={cn(
          "relative flex size-4 shrink-0 items-center justify-center rounded-full border-[1.5px] border-(--habit)",
          done && "bg-(--habit-fill) text-(--habit-ink)",
          done && pop && "done-pop",
        )}
      >
        {done && <Check className="size-2.5" strokeWidth={3.5} />}
        {slow && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[4px] animate-spin rounded-full border-2 border-foreground/10 border-t-(--habit) motion-reduce:animate-none"
          />
        )}
      </span>
      <span className="truncate" dir="auto">{habit.title}</span>
    </button>
  );
}

/** Today's habits as chips, one tap to check in. Nothing when no habit is running today. */
export default function HabitCheckIn({ habits }: { habits: HabitsResponse }) {
  const { t } = useTranslation();
  const toggle = useToggleHabitEntry();
  const today = habits.today;
  const active = habits.habits.filter(
    (h) => !h.isArchived && h.startKey <= today && (h.lastKey === null || h.lastKey >= today),
  );
  if (!active.length) return null;

  return (
    <div className={CHIP_ROW}>
      <span className={CHIP_ROW_LABEL}>
        <CalendarCheck2 className="size-3.5" />
        {t("dashboard.today.checkIn")}
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
        {active.map((h) => (
          <CheckInChip key={h.id} habit={h} today={today} onToggle={() => toggle.mutate({ habitId: h.id, date: today })} />
        ))}
      </div>
    </div>
  );
}
