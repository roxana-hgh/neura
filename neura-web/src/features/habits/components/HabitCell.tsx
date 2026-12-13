import { useState, type CSSProperties, type ReactNode } from "react";
import { format } from "date-fns";
import { Check } from "lucide-react";
import { fromDayKey, type CellState } from "@/features/habits/lib/habitDate";
import { cn } from "@/lib/utils";
import i18n from "@/i18n/i18n";
import { useSlowFlag } from "@/hooks/useSlowFlag";
import { useHabitTogglePending } from "@/features/habits/hooks/useHabits";

interface HabitCellProps {
  dayKey: string;
  state: CellState;
  color: string;
  /** Set to show a loader while this day's toggle is slow to save */
  habitId?: string;
  isToday?: boolean;
  /** "xs" = heatmap square, "md" = month calendar day, "lg" = week row checkbox */
  size?: "xs" | "md" | "lg";
  /** shown inside the cell, e.g. the day number in month view */
  label?: ReactNode;
  onToggle: (dayKey: string) => void;
  className?: string;
}

const SIZE_CLASS = {
  xs: "size-3 rounded-[3px]",
  md: "w-full aspect-square rounded-lg text-xs font-medium",
  lg: "size-7 sm:size-8.5 rounded-xl",
};

const STATE_TEXT: Record<CellState, string> = {
  get done() { return i18n.t("habits.state.done"); },
  get open() { return i18n.t("habits.state.open"); },
  get inactive() { return i18n.t("habits.state.inactive"); },
  get future() { return i18n.t("habits.state.future"); },
};

/** A ring that spins round the cell when its save is slow (not on heatmap squares: too many, too small). */
function SlowSaveRing({ habitId, dayKey, size }: { habitId: string; dayKey: string; size: "md" | "lg" }) {
  const slow = useSlowFlag(useHabitTogglePending(habitId, dayKey));
  if (!slow) return null;
  // a circle that clears the cell's rounded corners (a spinning square looks broken)
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute animate-spin rounded-full border-2 border-foreground/10 border-t-(--habit) motion-reduce:animate-none",
        size === "lg" ? "-inset-[4px]" : "-inset-[7px]",
      )}
    />
  );
}

export function HabitCell({ dayKey, state, color, habitId, isToday, size = "lg", label, onToggle, className }: HabitCellProps) {
  const clickable = state === "done" || state === "open";
  // pop only when the user marks the day done, not for days that load as done
  const [pop, setPop] = useState(false);
  const title = `${format(fromDayKey(dayKey), "EEE, MMM d, yyyy")} · ${STATE_TEXT[state]}`;

  return (
    <button
      type="button"
      disabled={!clickable}
      aria-pressed={clickable ? state === "done" : undefined}
      aria-label={title}
      title={title}
      onClick={() => {
        setPop(state === "open");
        onToggle(dayKey);
      }}
      style={{ "--habit": color } as CSSProperties}
      className={cn(
        "habit-tint relative inline-flex shrink-0 items-center justify-center transition-[background-color,transform,box-shadow] duration-150",
        SIZE_CLASS[size],
        clickable && "cursor-pointer active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        state === "done" && "bg-(--habit-fill) text-(--habit-ink) hover:brightness-95",
        state === "done" && pop && "done-pop",
        state === "open" &&
          "bg-muted text-muted-foreground hover:bg-[color-mix(in_srgb,var(--habit)_28%,transparent)] hover:text-foreground",
        state === "inactive" && "bg-muted/35 text-muted-foreground/40 cursor-default",
        state === "future" &&
          (size === "xs" ? "bg-muted/20 cursor-default" : "border border-dashed border-border bg-transparent text-muted-foreground/50 cursor-default"),
        isToday && (size === "xs" ? "ring-1 ring-foreground/60" : "ring-2 ring-(--habit) ring-offset-2 ring-offset-card"),
        className,
      )}
    >
      {label ?? (state === "done" && size === "lg" && <Check className="size-[55%]" strokeWidth={3} />)}
      {habitId && size !== "xs" && <SlowSaveRing habitId={habitId} dayKey={dayKey} size={size} />}
    </button>
  );
}
