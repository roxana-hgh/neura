import { Link } from "react-router-dom";
import { CheckCheck, Flag } from "lucide-react";
import { useTranslation } from "react-i18next";
import EmptyState from "@/components/shared/EmptyState";
import SectionCard from "@/components/shared/SectionCard";
import { cn } from "@/lib/utils";
import { FOCUS_RING } from "@/features/dashboard/utils/styles";
import TaskListItem from "@/features/tasks/components/task-list/TaskListItem";
import type { PriorityReason, PriorityTask } from "@/features/dashboard/utils/agenda";

const MAX_ROWS = 6;

const REASON_STYLES: Record<PriorityReason, string> = {
  overdue: "text-destructive",
  today: "text-primary",
  important: "text-amber-600 dark:text-amber-400",
};

/** Overdue, due today and urgent high-priority tasks, grouped by why they're here. */
export default function PriorityTasks({ items, isLoading, className }: { items: PriorityTask[]; isLoading: boolean; className?: string }) {
  const { t } = useTranslation();
  const visible = items.slice(0, MAX_ROWS);
  const counts = items.reduce<Record<PriorityReason, number>>(
    (acc, i) => ({ ...acc, [i.reason]: acc[i.reason] + 1 }),
    { overdue: 0, today: 0, important: 0 },
  );

  return (
    <SectionCard
      icon={<Flag className="size-4 text-muted-foreground" />}
      title={t("dashboard.priority.title")}
      viewAllTo="/tasks"
      className={cn("h-full", className)}
      contentClassName="flex flex-col px-2 pb-2"
    >
      {isLoading ? (
        <div className="space-y-2 px-2">{[0, 1, 2].map((i) => <div key={i} className="h-9 animate-pulse motion-reduce:animate-none rounded-lg bg-muted/60" />)}</div>
      ) : !visible.length ? (
        <EmptyState compact className="flex-1" icon={CheckCheck} title={t("dashboard.priority.empty")} description={t("dashboard.priority.emptyHint")} />
      ) : (
        <div>
          {visible.map((item, i) => (
            <div key={item.task.id}>
              {item.reason !== visible[i - 1]?.reason && (
                <p className={cn("flex items-center gap-1.5 px-2 pt-2 pb-0.5 text-xs font-semibold", REASON_STYLES[item.reason])}>
                  {t(`dashboard.priority.${item.reason}`)}
                  <span className="rounded-full bg-current/10 px-1.5 tabular-nums">{counts[item.reason]}</span>
                </p>
              )}
              <TaskListItem task={item.task} compact />
            </div>
          ))}
          {items.length > MAX_ROWS && (
            <Link to="/tasks" className={cn("block rounded-md px-2 pt-1.5 text-xs text-muted-foreground hover:text-foreground", FOCUS_RING)}>
              {t("dashboard.priority.more", { count: items.length - MAX_ROWS })}
            </Link>
          )}
        </div>
      )}
    </SectionCard>
  );
}
