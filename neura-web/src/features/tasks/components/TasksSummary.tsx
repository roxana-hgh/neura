import { useMemo } from "react";
import { AlarmClock, CalendarCheck, CircleDashed, CircleCheck } from "lucide-react";
import StatTile from "@/components/shared/StatTile";
import type { Task } from "@/features/tasks/types/task";
import { getTaskStats } from "@/features/tasks/utils/taskStats";
import { useTranslation } from "react-i18next";

interface TasksSummaryProps {
  tasks: Task[] | undefined;
  isLoading?: boolean;
}

function TasksSummary({ tasks, isLoading }: TasksSummaryProps) {
  const { t } = useTranslation();
  const stats = useMemo(() => getTaskStats(tasks ?? []), [tasks]);

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile
        isLoading={isLoading}
        icon={<CircleDashed className="size-3.5" />}
        label={t("tasks.summary.open")}
        value={stats.open}
        hint={t("tasks.summary.openHint")}
      />
      <StatTile
        isLoading={isLoading}
        icon={<CalendarCheck className="size-3.5 text-primary" />}
        label={t("tasks.summary.dueToday")}
        value={stats.dueToday}
        hint={stats.dueToday ? t("tasks.summary.dueTodayHint") : t("tasks.summary.nothingDue")}
      />
      <StatTile
        isLoading={isLoading}
        icon={<AlarmClock className="size-3.5 text-rose-500" />}
        label={t("tasks.summary.overdue")}
        value={
          <span className={stats.overdue ? "text-rose-600 dark:text-rose-400" : undefined}>{stats.overdue}</span>
        }
        hint={stats.overdue ? t("tasks.summary.overdueHint") : t("tasks.summary.onTrack")}
      />
      <StatTile
        isLoading={isLoading}
        icon={<CircleCheck className="size-3.5 text-emerald-500" />}
        label={t("tasks.summary.done")}
        value={stats.doneThisWeek}
        hint={t("tasks.summary.doneHint")}
      />
    </div>
  );
}

export default TasksSummary;
