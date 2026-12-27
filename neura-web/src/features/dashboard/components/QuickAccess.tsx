import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, LayoutList, ShoppingCart } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import QuietSection from "@/features/dashboard/components/QuietSection";
import { PRESSABLE } from "@/features/dashboard/utils/styles";
import { useShoppingLists } from "@/features/shopping/hooks/useShopping";
import { useTasksStore } from "@/features/tasks/stores/tasksStore";
import type { Task } from "@/features/tasks/types/task";
import { getListColorClass } from "@/features/tasks/utils/colorMapper";

const MAX_LISTS = 4;

/** Straight to a list: shopping in one row, then the task lists with something open, last used first. */
export default function QuickAccess({ tasks, className }: { tasks: Task[]; className?: string }) {
  const { t } = useTranslation();
  const { data: shopping = [] } = useShoppingLists();
  const lists = useTasksStore((s) => s.lists);

  const projects = useMemo(() => {
    const byList = new Map<string, { open: number; lastUsed: string }>();
    for (const task of tasks) {
      if (task.list_id == null) continue;
      const entry = byList.get(String(task.list_id)) ?? { open: 0, lastUsed: "" };
      if (!task.completed) entry.open++;
      // a list was last used when a task was last added to it or finished in it
      for (const at of [task.created_at, task.completed_at]) if (at && at > entry.lastUsed) entry.lastUsed = at;
      byList.set(String(task.list_id), entry);
    }
    return lists
      .flatMap((list) => {
        const entry = byList.get(String(list.id));
        return entry?.open ? [{ list, ...entry }] : [];
      })
      .sort((a, b) => b.lastUsed.localeCompare(a.lastUsed))
      .slice(0, MAX_LISTS);
  }, [lists, tasks]);

  const toBuy = shopping.filter((l) => l.itemCount > l.checkedCount);
  if (!toBuy.length && !projects.length) return null;
  const row = cn("flex min-h-10 items-center gap-3 rounded-lg px-2 sm:min-h-9", PRESSABLE);

  return (
    <QuietSection id="lists" icon={<LayoutList className="size-4 text-muted-foreground" />} title={t("dashboard.lists.title")} viewAllTo="/lists" className={className}>
      <ul>
        {toBuy.length > 0 && (
          <li>
            <Link to={toBuy.length === 1 ? `/shopping/${toBuy[0].id}` : "/shopping"} className={row}>
              <ShoppingCart aria-hidden="true" className="-mx-0.5 size-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{t("dashboard.lists.shopping")}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{t("dashboard.lists.activeLists", { count: toBuy.length })}</span>
              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        )}
        {projects.map(({ list, open }) => (
          <li key={list.id}>
            <Link to={`/list/${list.id}`} className={row}>
              <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-[3px]", getListColorClass(list.color))} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium"><bdi>{list.name}</bdi></span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{t("dashboard.lists.openTasks", { count: open })}</span>
              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </QuietSection>
  );
}
