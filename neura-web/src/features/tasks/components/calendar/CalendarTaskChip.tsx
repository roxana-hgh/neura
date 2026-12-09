import { Check } from "lucide-react";
import type { Task } from "@/features/tasks/types/task";
import { isTaskOverdue, PRIORITY_STYLES } from "@/features/tasks/utils/calendar";
import { formatDueTime } from "@/lib/time";
import { cn } from "@/lib/utils";

interface Props {
  task: Task;
  /** Opens the task's details; the click doesn't reach the day cell behind it */
  onOpen: (task: Task) => void;
  /** Hide the time (the time grid's all-day lane only holds tasks without one) */
  hideTime?: boolean;
}

// Compact one-line task used in month cells and the all-day lane; the start bar shows priority
export function CalendarTaskChip({ task, onOpen, hideTime = false }: Props) {
  const overdue = isTaskOverdue(task);
  const time = !hideTime && task.due_time ? formatDueTime(task.due_time) : null;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen(task);
      }}
      title={time ? `${time} · ${task.title}` : task.title}
      className={cn(
        "relative flex w-full min-w-0 cursor-pointer items-center gap-1 rounded-md py-0.5 ps-2 pe-1.5 text-start text-[11px] leading-4 font-medium transition-colors",
        "before:absolute before:inset-y-1 before:start-0.5 before:w-0.5 before:rounded-full",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        PRIORITY_STYLES[task.priority].bar,
        overdue
          ? "bg-red-500/10 text-red-600 hover:bg-red-500/15 dark:text-red-400"
          : "bg-muted/70 text-foreground/85 hover:bg-muted",
        task.completed && "text-muted-foreground opacity-60",
      )}
    >
      {task.completed && <Check className="size-3 shrink-0" />}
      {time && <span className="shrink-0 tabular-nums opacity-70">{time.replace(":00", "")}</span>}
      <span className={cn("truncate", task.completed && "line-through")} dir="auto">{task.title}</span>
    </button>
  );
}
