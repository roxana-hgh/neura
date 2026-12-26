import { useState } from "react";
import { Bell, Check, HeartHandshake, Home, Phone, Plus, Receipt, ShoppingCart, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/shared/EmptyState";
import SectionCard from "@/components/shared/SectionCard";
import { cn } from "@/lib/utils";
import { FOCUS_RING } from "@/features/dashboard/utils/styles";
import type { Task } from "@/features/tasks/types/task";
import { useToggleTask } from "@/features/tasks/hooks/useTasks";
import { useSlowFlag } from "@/hooks/useSlowFlag";
import { getDueInfo } from "@/features/tasks/utils/taskStats";
import { useCompleteReminder } from "@/features/reminders/hooks/useReminders";
import { ReminderFormDialog } from "@/features/reminders/components/ReminderFormDialog";
import { formatWhen } from "@/features/reminders/lib/reminderTime";
import type { Reminder } from "@/features/reminders/types/reminder";
import { lifeKind, type LifeItem, type LifeKind } from "@/features/dashboard/utils/agenda";

const MAX_ROWS = 6;

const KIND_STYLES: Record<LifeKind, { icon: LucideIcon; tile: string }> = {
  bill: { icon: Receipt, tile: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400" },
  call: { icon: Phone, tile: "bg-sky-500/12 text-sky-600 dark:text-sky-400" },
  shop: { icon: ShoppingCart, tile: "bg-orange-500/12 text-orange-600 dark:text-orange-400" },
  home: { icon: Home, tile: "bg-violet-500/12 text-violet-600 dark:text-violet-400" },
  other: { icon: Bell, tile: "bg-amber-500/12 text-amber-600 dark:text-amber-400" },
};

function LifeRow({ item, onOpenTask, onEditReminder }: { item: LifeItem; onOpenTask: (task: Task) => void; onEditReminder: (r: Reminder) => void }) {
  const { t } = useTranslation();
  const toggle = useToggleTask();
  const complete = useCompleteReminder();

  const title = item.kind === "reminder" ? item.reminder.title : item.task.title;
  const tagText = item.kind === "task" ? item.task.tags.map((tag) => tag.name).join(" ") : "";
  const kind = KIND_STYLES[lifeKind(`${tagText} ${title}`)];
  const when =
    item.kind === "reminder"
      ? formatWhen(item.reminder.nextAt)
      : item.task.due_date
        ? getDueInfo(item.task).label
        : t("dashboard.life.noDate");
  const pending = toggle.isPending || complete.isPending;
  // tapped: the button fills and pops, the title is struck through, then the row leaves (the hooks hold it a moment)
  const [completing, setCompleting] = useState(false);
  const slow = useSlowFlag(pending);
  const markDone = () => {
    setCompleting(true);
    const options = { onError: () => setCompleting(false) };
    if (item.kind === "reminder") complete.mutate({ id: item.reminder.id }, options);
    else toggle.mutate({ id: item.task.id, completed: true }, options);
  };

  return (
    <li className="flex items-center gap-3 rounded-lg px-2 py-1 md:py-1.5 transition-colors hover:bg-muted/40">
      <span className={cn("flex size-7 shrink-0 items-center md:size-8 justify-center rounded-lg", kind.tile)}>
        <kind.icon className="size-4" />
      </span>
      <button
        type="button"
        onClick={() => (item.kind === "reminder" ? onEditReminder(item.reminder) : onOpenTask(item.task))}
        className={cn("min-w-0 flex-1 rounded-md text-start", FOCUS_RING)}
      >
        <span className={cn("block truncate text-[13px] md:text-sm transition-colors duration-300", completing && "text-muted-foreground")} dir="auto">
          <span className={cn(completing && "strike-draw")}>{title}</span>
        </span>
        <span className={cn("block truncate text-[11px] md:text-xs", item.overdue ? "font-medium text-destructive" : "text-muted-foreground")}>
          {when}
        </span>
      </button>
      <Button
        variant="outline"
        size="icon-xs"
        disabled={pending || completing}
        aria-busy={slow || undefined}
        onClick={markDone}
        aria-label={t("dashboard.life.markDone")}
        title={t("dashboard.life.markDone")}
        className={cn(
          // a thumb-sized hit area around the small circle on phones
          "relative text-muted-foreground max-md:after:absolute max-md:after:-inset-2 hover:border-primary/50 hover:text-primary-ink disabled:opacity-100",
          completing && "done-pop border-primary bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
        )}
      >
        <Check strokeWidth={completing ? 3 : 2} />
        {slow && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[4px] animate-spin rounded-full border-2 border-primary/20 border-t-primary motion-reduce:animate-none"
          />
        )}
      </Button>
    </li>
  );
}

/** Bills, errands, calls and chores: reminders plus life-admin tasks, each one tap from done. */
export default function LifeReminders({
  items, isLoading, onOpenTask, className,
}: { items: LifeItem[]; isLoading: boolean; onOpenTask: (task: Task) => void; className?: string }) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <SectionCard
      icon={<HeartHandshake className="size-4 text-muted-foreground" />}
      title={t("dashboard.life.title")}
      description={t("dashboard.life.description")}
      viewAllTo="/reminders"
      action={
        <Button variant="ghost" size="icon-xs" onClick={() => setCreateOpen(true)} aria-label={t("dashboard.life.newReminder")} title={t("dashboard.life.newReminder")} className="text-muted-foreground">
          <Plus />
        </Button>
      }
      className={cn("h-full", className)}
      contentClassName="flex flex-col px-2 pb-2"
    >
      {isLoading ? (
        <div className="space-y-2 px-2">{[0, 1, 2].map((i) => <div key={i} className="h-10 animate-pulse motion-reduce:animate-none rounded-lg bg-muted/60" />)}</div>
      ) : !items.length ? (
        <EmptyState
          compact
          className="flex-1"
          icon={HeartHandshake}
          title={t("dashboard.life.empty")}
          description={t("dashboard.life.emptyHint")}
          action={
            <Button size="sm" variant="outline" onClick={() => setCreateOpen(true)}>
              <Plus /> {t("dashboard.life.newReminder")}
            </Button>
          }
        />
      ) : (
        <>
          <ul className="space-y-0.5">
            {items.slice(0, MAX_ROWS).map((item) => (
              <LifeRow key={item.key} item={item} onOpenTask={onOpenTask} onEditReminder={setEditing} />
            ))}
          </ul>
          {items.length > MAX_ROWS && (
            <p className="px-2 pt-1.5 text-xs text-muted-foreground">{t("dashboard.life.more", { count: items.length - MAX_ROWS })}</p>
          )}
        </>
      )}
      <ReminderFormDialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} reminder={editing} />
      <ReminderFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </SectionCard>
  );
}
