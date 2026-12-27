import { Link } from "react-router-dom";
import { CheckCheck, Flag, Plus, Timer, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import SectionCard from "@/components/shared/SectionCard";
import { cn } from "@/lib/utils";
import { useAskNeura } from "@/features/assistant/hooks/useAskNeura";
import AddNewTask from "@/features/tasks/components/AddTask";
import TaskGoalBadge from "@/features/tasks/components/TaskGoalBadge";
import { useTaskCheck } from "@/features/tasks/hooks/useTaskCheck";
import { useTasksStore } from "@/features/tasks/stores/tasksStore";
import type { Task } from "@/features/tasks/types/task";
import { PRIORITY_STYLES } from "@/features/tasks/utils/calendar";
import { getListColorClass } from "@/features/tasks/utils/colorMapper";
import { DUE_TONE_STYLES, getDueInfo } from "@/features/tasks/utils/taskStats";
import LoadError from "@/features/dashboard/components/LoadError";
import RowSkeleton from "@/features/dashboard/components/RowSkeleton";
import type { LoadState } from "@/features/dashboard/hooks/useDashboardAgenda";
import type { PriorityTask } from "@/features/dashboard/utils/agenda";
import { FOCUS_RING } from "@/features/dashboard/utils/styles";

function PriorityRow({ task, first, now, onOpen }: { task: Task; first: boolean; now: Date; onOpen: () => void }) {
  const { t } = useTranslation();
  const list = useTasksStore((s) => s.lists.find((l) => l.id === task.list_id));
  const { done, pending, completing, toggle } = useTaskCheck(task);
  const due = getDueInfo(task, now);
  const priority = PRIORITY_STYLES[task.priority];

  return (
    <li className={cn("group flex items-start gap-3 rounded-lg px-2 py-2 transition-[background-color,opacity] hover:bg-muted/40", completing && "task-completing")}>
      <span className="flex h-5 items-center">
        <Checkbox
          checked={done}
          loading={pending}
          onCheckedChange={(c) => toggle(c === true)}
          aria-label={t(done ? "tasks.item.markNotDone" : "tasks.item.markDone", { title: task.title })}
          className="size-4 after:absolute after:-inset-2.5"
        />
      </span>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={onOpen} className={cn("block w-full cursor-pointer rounded-sm text-start max-sm:-my-1 max-sm:py-1", FOCUS_RING)}>
          <span className={cn("line-clamp-2 leading-5 transition-colors duration-300", first ? "text-[15px] font-semibold" : "text-sm font-medium", done && "text-muted-foreground")}>
            <bdi className={cn(completing && "strike-draw")}>{task.title}</bdi>
          </span>
        </button>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className={DUE_TONE_STYLES[due.tone]}>{due.tone === "overdue" ? t("tasks.due.overdue", { label: due.label }) : due.label}</span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className={cn("size-2 rounded-full", priority.dot)} />
            {priority.label}
          </span>
          {list && (
            <Link to={`/list/${list.id}`} className={cn("inline-flex min-w-0 items-center gap-1.5 rounded-sm text-muted-foreground hover:text-foreground max-sm:py-1", FOCUS_RING)}>
              <span className={cn("size-2 shrink-0 rounded-[3px]", getListColorClass(list.color ?? "gray"))} />
              <span className="truncate" dir="auto">{list.name}</span>
            </Link>
          )}
          {task.goal && <TaskGoalBadge goal={task.goal} className="max-w-52 text-[11px]" />}
        </div>
      </div>
      <Button
        asChild
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground transition-opacity max-sm:size-9 pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100"
      >
        <Link to={`/focus?task=${task.id}`} aria-label={t("dashboard.priority.focusOn", { title: task.title })} title={t("dashboard.briefing.startFocus")}>
          <Timer />
        </Link>
      </Button>
    </li>
  );
}

interface Props {
  items: PriorityTask[];
  /** The few of `items` to list */
  shown: PriorityTask[];
  hasTasks: boolean;
  state: LoadState;
  now: Date;
  onOpenTask: (task: Task) => void;
  className?: string;
}

/** The few tasks that deserve today, and the dashboard's one summary of what's overdue. */
export default function PriorityTasks({ items, shown, hasTasks, state, now, onOpenTask, className }: Props) {
  const { t } = useTranslation();
  const ask = useAskNeura();
  const overdue = items.filter((i) => i.reason === "overdue");
  const hiddenOverdue = overdue.length - shown.filter((i) => i.reason === "overdue").length;
  const hiddenOther = items.length - shown.length - hiddenOverdue;

  return (
    <SectionCard
      icon={<Flag className="size-4 text-muted-foreground" />}
      title={t("dashboard.priority.title")}
      viewAllTo="/tasks"
      className={className}
      contentClassName="px-2 pt-1.5 pb-2.5"
    >
      {state.loading ? (
        <div className="px-2 pt-1.5"><RowSkeleton rows={4} className="h-11" /></div>
      ) : state.failed ? (
        <div className="px-2"><LoadError onRetry={state.retry} /></div>
      ) : !shown.length ? (
        <div className="flex flex-wrap items-center gap-3 px-2 py-2.5">
          <CheckCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
          <p className="min-w-0 flex-1 basis-52 text-sm text-pretty text-muted-foreground">
            {hasTasks ? t("dashboard.priority.empty") : t("dashboard.priority.none")}
          </p>
          <AddNewTask trigger={<Button type="button" size="sm" variant="outline"><Plus /> {t("dashboard.newTask")}</Button>} />
        </div>
      ) : (
        <>
          <ul>
            {shown.map(({ task }, i) => (
              <PriorityRow key={task.id} task={task} first={i === 0} now={now} onOpen={() => onOpenTask(task)} />
            ))}
          </ul>
          {hiddenOther > 0 && (
            <Link to="/tasks" className={cn("mx-2 inline-block rounded-md py-1 text-xs text-muted-foreground hover:text-foreground", FOCUS_RING)}>
              {t("dashboard.priority.more", { count: hiddenOther })}
            </Link>
          )}
          {(hiddenOverdue > 0 || overdue.length > 1) && (
            <div className="mx-2 mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border/70 pt-2.5 pb-1">
              <p className="flex min-w-0 flex-1 basis-48 items-center gap-2 text-[13px] text-muted-foreground">
                <TriangleAlert aria-hidden="true" className="size-4 shrink-0 text-warning" />
                {t("dashboard.priority.overdue", { count: overdue.length })}
              </p>
              <Button size="sm" variant="outline" onClick={() => ask(t("assistant.quick.review_overdue.message"), "review_overdue")}>
                {t("dashboard.briefing.reviewWithNeura")}
              </Button>
            </div>
          )}
        </>
      )}
    </SectionCard>
  );
}
