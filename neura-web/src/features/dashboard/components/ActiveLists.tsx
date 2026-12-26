import { useMemo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { FolderKanban, LayoutList, ShoppingCart } from "lucide-react";
import { useTranslation } from "react-i18next";
import SectionCard from "@/components/shared/SectionCard";
import { cn } from "@/lib/utils";
import { FOCUS_RING } from "@/features/dashboard/utils/styles";
import type { Task } from "@/features/tasks/types/task";
import { useTasksStore } from "@/features/tasks/stores/tasksStore";
import { getListColorClass } from "@/features/tasks/utils/colorMapper";
import { useShoppingLists } from "@/features/shopping/hooks/useShopping";
import { getShoppingColor } from "@/features/shopping/lib/shoppingColors";

const MAX_SHOPPING = 3;
const MAX_PROJECTS = 4;

function Column({ icon, title, to, children }: { icon: ReactNode; title: string; to: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Link to={to} className={cn("flex w-fit items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground hover:text-foreground", FOCUS_RING)}>
        {icon}
        {title}
      </Link>
      {children}
    </div>
  );
}

function Empty({ text, to }: { text: string; to: string }) {
  const { t } = useTranslation();
  return (
    <p className="rounded-lg border border-dashed border-border px-3 py-3 sm:py-4 text-center text-xs text-muted-foreground">
      {text}{" "}
      <Link to={to} className={cn("rounded-sm font-medium text-primary hover:underline", FOCUS_RING)}>{t("dashboard.lists.create")}</Link>
    </p>
  );
}

/** Shopping lists with what's left to buy, and task lists with their open tasks. */
export default function ActiveLists({ tasks, className }: { tasks: Task[]; className?: string }) {
  const { t } = useTranslation();
  const { data: shopping = [], isPending } = useShoppingLists();
  const lists = useTasksStore((s) => s.lists);

  // lists with something left to buy first
  const shoppingLists = useMemo(
    () =>
      [...shopping]
        .sort((a, b) => Number(b.itemCount - b.checkedCount > 0) - Number(a.itemCount - a.checkedCount > 0) || a.position - b.position)
        .slice(0, MAX_SHOPPING),
    [shopping],
  );

  const projects = useMemo(() => {
    const counts = new Map<string, { open: number; total: number }>();
    for (const task of tasks) {
      if (task.list_id == null) continue;
      const c = counts.get(String(task.list_id)) ?? { open: 0, total: 0 };
      c.total++;
      if (!task.completed) c.open++;
      counts.set(String(task.list_id), c);
    }
    return lists
      .map((list) => ({ list, ...(counts.get(String(list.id)) ?? { open: 0, total: 0 }) }))
      .sort((a, b) => b.open - a.open)
      .slice(0, MAX_PROJECTS);
  }, [lists, tasks]);

  return (
    <SectionCard icon={<LayoutList className="size-4 text-muted-foreground" />} title={t("dashboard.lists.title")} className={className} contentClassName="px-2 pb-3">
      <div className="grid gap-4 sm:grid-cols-2">
        <Column icon={<ShoppingCart className="size-3.5" />} title={t("dashboard.lists.shopping")} to="/shopping">
          {isPending ? (
            <div className="space-y-2">{[0, 1].map((i) => <div key={i} className="h-14 animate-pulse motion-reduce:animate-none rounded-lg bg-muted/60" />)}</div>
          ) : !shoppingLists.length ? (
            <Empty text={t("dashboard.lists.noShopping")} to="/shopping" />
          ) : (
            shoppingLists.map((list) => {
              const color = getShoppingColor(list.color);
              const left = list.itemCount - list.checkedCount;
              const ratio = list.itemCount ? list.checkedCount / list.itemCount : 0;
              return (
                <Link key={list.id} to={`/shopping/${list.id}`} className={cn("block rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/40 active:bg-muted", FOCUS_RING)}>
                  <div className="flex items-center gap-2.5">
                    <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg", color.tile)}>
                      <ShoppingCart className="size-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[13px] font-medium" dir="auto">{list.name}</span>
                        <span className={cn("shrink-0 text-[11px]", left ? "text-muted-foreground" : "text-emerald-600 dark:text-emerald-400")}>
                          {left ? t("dashboard.lists.toBuy", { count: left }) : t("dashboard.lists.allBought")}
                        </span>
                      </div>
                      {list.preview.length > 0 && (
                        <p className="truncate text-[11px] text-muted-foreground" dir="auto">{list.preview.join(", ")}</p>
                      )}
                    </div>
                  </div>
                  {list.itemCount > 0 && (
                    <div className="ms-[2.375rem] mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn("h-full w-full rounded-full transition-transform duration-500 motion-reduce:transition-none ltr:origin-left rtl:origin-right", color.bar)}
                        style={{ transform: `scaleX(${ratio})` }}
                      />
                    </div>
                  )}
                </Link>
              );
            })
          )}
        </Column>

        <Column icon={<FolderKanban className="size-3.5" />} title={t("dashboard.lists.projects")} to="/lists">
          {!projects.length ? (
            <Empty text={t("dashboard.lists.noProjects")} to="/lists" />
          ) : (
            projects.map(({ list, open, total }) => (
              <Link key={list.id} to={`/list/${list.id}`} className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/40 active:bg-muted", FOCUS_RING)}>
                <span className={cn("size-2.5 shrink-0 rounded-full", getListColorClass(list.color))} />
                <span className="min-w-0 flex-1 truncate text-[13px]" dir="auto">{list.name}</span>
                <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                  {open ? t("dashboard.lists.openTasks", { count: open }) : total ? t("dashboard.lists.noOpenTasks") : ""}
                </span>
              </Link>
            ))
          )}
        </Column>
      </div>
    </SectionCard>
  );
}
