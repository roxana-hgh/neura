import { useState } from "react";
import type { ReactNode } from "react";
import { CalendarDays, ListChecks, Repeat, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { Task } from "@/features/tasks/types/task";
import { useTasksStore } from "@/features/tasks/stores/tasksStore";
import { getListColorClass } from "@/features/tasks/utils/colorMapper";
import { PRIORITY_STYLES } from "@/features/tasks/utils/calendar";
import { DUE_TONE_STYLES, getDueInfo } from "@/features/tasks/utils/taskStats";
import { describeTaskRepeat } from "@/features/tasks/utils/taskRepeat";
import EditTask from "@/features/tasks/components/EditTask";
import TaskDetail from "@/features/tasks/components/TaskDetail";
import TaskGoalBadge from "@/features/tasks/components/TaskGoalBadge";
import TagChip from "@/features/tasks/components/tags/TagChip";
import AlertDialog from "@/components/shared/AlertDialog";
import { useDeleteTask } from "@/features/tasks/hooks/useTasks";
import { useTaskCheck } from "@/features/tasks/hooks/useTaskCheck";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface Iprops {
  task: Task;
  /** Dashboard widget mode: no description and no edit/delete actions */
  compact?: boolean;
  /** Grip button rendered before the checkbox; only set in the "Custom" sort */
  dragHandle?: ReactNode;
}

function TaskListItem({ task, compact = false, dragHandle }: Iprops) {
  const { t } = useTranslation();
  const list = useTasksStore((s) => s.lists.find((l) => l.id === task.list_id));
  const [alertOpen, setAlertOpen] = useState(false);
  const { done, pending, completing, toggle } = useTaskCheck(task);
  const { mutate: deleteTask } = useDeleteTask();

  const due = getDueInfo(task);
  const repeatLabel = describeTaskRepeat(task);
  const priority = PRIORITY_STYLES[task.priority];
  const subtasks = task.subtasks ?? [];
  const subtasksDone = subtasks.filter((s) => s.completed).length;
  const checkboxId = `task-item-${task.id}`;
  const maxTags = compact ? 2 : 3;
  const tags = task.tags ?? [];

  return (
    <>
      <div
        className={cn(
          "task-item group flex w-full items-start gap-3 rounded-lg transition-[background-color,opacity] hover:bg-muted/40",
          completing && "task-completing",
          compact ? "px-2 py-1.5" : "px-2 py-2.5 sm:px-3",
          dragHandle && "gap-2 ps-1 sm:ps-1.5",
        )}
      >
        {dragHandle}

        {/* ── Checkbox (kept outside the TaskDetail trigger) ── */}
        <div className="flex h-5 items-center" onClick={(e) => e.stopPropagation()}>
          <Checkbox
            checked={done}
            id={checkboxId}
            loading={pending}
            // phones: a bigger box with a thumb-sized hit area around it
            className={cn(compact && "max-sm:size-4 max-sm:after:absolute max-sm:after:-inset-2.5")}
            aria-label={done ? t("tasks.item.markNotDone", { title: task.title }) : t("tasks.item.markDone", { title: task.title })}
            onCheckedChange={(checked) => toggle(checked === true)}
          />
        </div>

        {/* ── Main content (opens TaskDetail) ── */}
        <TaskDetail
          task={task}
          trigger={
            <div className="min-w-0 grow cursor-pointer">
              <p
                dir="auto"
                className={cn(
                  "truncate leading-5 transition-colors duration-300",
                  compact ? "text-[13px]" : "text-sm",
                  done ? "text-muted-foreground" : "font-medium",
                  done && !completing && "line-through",
                )}
              >
                {/* while it's being ticked, the line is drawn across instead of appearing at once */}
                <span className={cn(completing && "strike-draw")}>{task.title}</span>
              </p>
              {!compact && task.description && (
                <p dir="auto" className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                  {task.description}
                </p>
              )}

              <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", compact ? "text-[11px] [&_svg]:size-3" : "mt-1.5 text-xs")}>
                <span className={cn("inline-flex items-center gap-1", DUE_TONE_STYLES[due.tone])}>
                  <CalendarDays className="size-3.5" />
                  {due.tone === "overdue" ? t("tasks.due.overdue", { label: due.label }) : due.label}
                </span>

                {repeatLabel && (
                  <span className="inline-flex items-center gap-1 text-muted-foreground" title={t("tasks.repeat.repeats", { rule: repeatLabel })}>
                    <Repeat className="size-3.5" />
                    {repeatLabel}
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <span className={cn("size-2 rounded-full", task.completed ? "bg-muted-foreground/40" : priority.dot)} />
                  {priority.label}
                </span>

                {subtasks.length > 0 && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 tabular-nums",
                      subtasksDone === subtasks.length ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground",
                    )}
                  >
                    <ListChecks className="size-3.5" />
                    {subtasksDone}/{subtasks.length}
                  </span>
                )}

                {list && (
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground">
                    <span className={cn("size-2 shrink-0 rounded-[3px]", getListColorClass(list.color ?? "gray"))} />
                    <span className="truncate">{list.name}</span>
                  </span>
                )}

                {task.goal && <TaskGoalBadge goal={task.goal} className="max-w-56 text-[11px]" />}

                {tags.length > 0 && (
                  <span className="inline-flex min-w-0 flex-wrap items-center gap-1">
                    {tags.slice(0, maxTags).map((tag) => (
                      <TagChip key={tag.id} tag={tag} size="sm" muted={task.completed} />
                    ))}
                    {tags.length > maxTags && (
                      <span
                        className="text-[11px] tabular-nums text-muted-foreground"
                        title={tags.slice(maxTags).map((t) => t.name).join(", ")}
                      >
                        +{tags.length - maxTags}
                      </span>
                    )}
                  </span>
                )}
              </div>
            </div>
          }
        />

        {/* ── Actions: on hover on desktop, always on touch screens ── */}
        {!compact && (
          <div
            className="task-action flex shrink-0 items-center gap-0.5 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
            onClick={(e) => e.stopPropagation()}
          >
            <EditTask task={task} />
            <Button
              size="icon-xs"
              aria-label={t("tasks.item.delete")}
              className="text-muted-foreground hover:text-destructive"
              variant="ghost"
              onClick={() => setAlertOpen(true)}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        )}
      </div>

      {alertOpen && (
        <AlertDialog
          title={t("tasks.item.deleteTitle")}
          description={t("tasks.item.deleteBody", { title: task.title })}
          acceptButtonText={t("common.delete")}
          AcceptButtonVariant="danger"
          open={alertOpen}
          setOpen={setAlertOpen}
          onConfirm={() => deleteTask(task.id)}
        />
      )}
    </>
  );
}

export default TaskListItem;
