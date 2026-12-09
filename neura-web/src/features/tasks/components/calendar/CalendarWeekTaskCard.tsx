import { useState } from "react";
import { AlertCircle, Clock, ListChecks } from "lucide-react";
import type { Task } from "@/features/tasks/types/task";
import { Checkbox } from "@/components/ui/checkbox";
import { useToggleTask } from "@/features/tasks/hooks/useTasks";
import { useTasksStore } from "@/features/tasks/stores/tasksStore";
import { getListColorClass } from "@/features/tasks/utils/colorMapper";
import { isTaskOverdue, PRIORITY_STYLES } from "@/features/tasks/utils/calendar";
import { formatDueTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

// Task card for the week agenda and the day overview: checkbox, title, priority, time, subtasks, list.
// The checkbox toggles; the rest of the card opens the task's details.
export function CalendarWeekTaskCard({ task, onOpen }: { task: Task; onOpen: (task: Task) => void }) {
  const { t } = useTranslation();
  const list = useTasksStore((s) => s.lists.find((l) => l.id === task.list_id));
  const { mutate: toggleTask } = useToggleTask();
  const [pending, setPending] = useState(false);
  const overdue = isTaskOverdue(task);
  const priority = PRIORITY_STYLES[task.priority];
  const subtasks = task.subtasks ?? [];
  const doneSubtasks = subtasks.filter((s) => s.completed).length;

  const onToggle = (checked: boolean) => {
    setPending(true);
    toggleTask({ id: task.id, completed: checked }, { onSettled: () => setPending(false) });
  };

  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border bg-background p-2 shadow-xs transition-colors",
        "hover:border-foreground/20",
        overdue && "border-red-500/30 bg-red-500/5",
        task.completed && "opacity-60",
      )}
    >
      <div className="pt-0.5">
        {pending ? (
          <div className="size-4 rounded-full border-2 border-muted-foreground border-t-transparent animate-spin" />
        ) : (
          <Checkbox
            checked={task.completed}
            onCheckedChange={(c) => onToggle(c === true)}
            aria-label={task.completed ? t("tasks.item.markNotDone", { title: task.title }) : t("tasks.item.markDone", { title: task.title })}
          />
        )}
      </div>

      <button
        type="button"
        onClick={() => onOpen(task)}
        className="min-w-0 flex-1 cursor-pointer rounded-sm text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
            <p
              dir="auto"
              className={cn(
                "text-[13px] leading-snug font-medium wrap-break-word line-clamp-2",
                task.completed && "line-through text-muted-foreground font-normal",
              )}
            >
              {task.title}
            </p>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
              <span className={cn("rounded px-1.5 py-px font-medium", priority.badge)}>
                {priority.label}
              </span>
              {task.due_time && (
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5 font-medium tabular-nums text-foreground/80",
                    overdue && "text-red-600 dark:text-red-400",
                  )}
                >
                  <Clock className="size-3" /> {formatDueTime(task.due_time)}
                </span>
              )}
              {overdue && (
                <span className="inline-flex items-center gap-0.5 font-medium text-red-600 dark:text-red-400">
                  <AlertCircle className="size-3" /> {t("tasks.sections.overdue")}
                </span>
              )}
              {subtasks.length > 0 && (
                <span className="inline-flex items-center gap-0.5 tabular-nums">
                  <ListChecks className="size-3" /> {doneSubtasks}/{subtasks.length}
                </span>
              )}
              {list && (
                <span className="inline-flex min-w-0 items-center gap-1">
                  <span className={cn("size-1.5 shrink-0 rounded-full", getListColorClass(list.color))} />
                  <span className="truncate max-w-20">{list.name}</span>
                </span>
              )}
            </div>
      </button>
    </div>
  );
}
