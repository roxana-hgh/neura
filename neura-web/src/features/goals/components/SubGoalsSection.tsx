import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Bell, ListChecks, MoreHorizontal, Pencil, Plus, Trash2, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import SectionCard from "@/components/shared/SectionCard";
import { ReminderFormDialog } from "@/features/reminders/components/ReminderFormDialog";
import { DeleteGoalDialog } from "@/features/goals/components/GoalActionDialogs";
import { GoalFormDialog } from "@/features/goals/components/GoalFormDialog";
import { GoalProgressBar } from "@/features/goals/components/GoalProgressBar";
import { UpdateProgressPopover } from "@/features/goals/components/GoalProgressPanel";
import { useCreateGoal, useSetGoalStatus } from "@/features/goals/hooks/useGoals";
import type { GoalDetail, SubGoal } from "@/features/goals/types/goal";
import { progressValueLabel } from "@/features/goals/utils/goalStyles";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

function SubGoalRow({ sub, goal, onEdit, onRemind, onDelete }: {
  sub: SubGoal; goal: GoalDetail;
  onEdit: () => void; onRemind: () => void; onDelete: () => void;
}) {
  const { t } = useTranslation();
  const setStatus = useSetGoalStatus();
  const done = sub.status === "completed";
  const measured = sub.metric !== "milestone";
  const dueDiffers = sub.endDate !== goal.endDate;

  return (
    <div className="group flex items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-muted/40 sm:px-3">
      {setStatus.isPending ? (
        <Spinner className="mt-0.5 shrink-0 text-muted-foreground" />
      ) : (
        <Checkbox
          className="mt-0.5"
          checked={done}
          onCheckedChange={(c) => setStatus.mutate({ id: sub.id, status: c ? "completed" : "active" })}
          aria-label={done ? t("goals.sub.markNotDone", { title: sub.title }) : t("goals.sub.markDone", { title: sub.title })}
        />
      )}
      <div className="min-w-0 flex-1">
        <button type="button" onClick={onEdit} className="block w-full cursor-pointer text-start">
          <p className={cn("text-sm", done && "text-muted-foreground line-through")}>{sub.title}</p>
        </button>
        {(measured || dueDiffers || sub.counts.tasks > 0 || sub.counts.reminders > 0 || sub.description) && (
          <div className="mt-1 space-y-1.5">
            {sub.description && <p className="line-clamp-2 text-xs text-muted-foreground">{sub.description}</p>}
            {measured && !done && (
              <div className="flex items-center gap-2">
                <GoalProgressBar progress={sub.progress} color={goal.color} className="max-w-40" />
                <span className="text-[11px] tabular-nums text-muted-foreground">{progressValueLabel(sub)}</span>
              </div>
            )}
            <div className="flex flex-wrap gap-x-3 text-[11px] text-muted-foreground">
              {dueDiffers && <span>{t("goals.sub.due", { date: format(parseISO(sub.endDate), "MMM d") })}</span>}
              {sub.counts.tasks > 0 && <span>{t("goals.sub.tasks", { done: sub.counts.tasksDone, total: sub.counts.tasks })}</span>}
              {sub.counts.reminders > 0 && <span className="inline-flex items-center gap-0.5"><Bell className="size-3" />{sub.counts.reminders}</span>}
            </div>
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
        {(sub.metric === "numeric" || sub.metric === "manual") && !done && (
          <UpdateProgressPopover
            goal={sub}
            trigger={
              <Button variant="ghost" size="icon-sm" aria-label={t("goals.sub.updateProgress")} title={t("goals.sub.updateProgress")} className="text-muted-foreground">
                <TrendingUp className="size-4" />
              </Button>
            }
          />
        )}
        <Button variant="ghost" size="icon-sm" onClick={onRemind} aria-label={t("goals.sub.addReminder")} title={t("goals.sub.remindMe")} className="text-muted-foreground">
          <Bell className="size-4" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={t("goals.sub.moreActions")} className="text-muted-foreground">
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onEdit}><Pencil /> {t("common.edit")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={onRemind}><Bell /> {t("goals.sub.addReminder")}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onDelete}><Trash2 /> {t("common.delete")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

/** Optional break-down of a goal. For milestone goals the sub-goals are the progress. */
export function SubGoalsSection({ goal }: { goal: GoalDetail }) {
  const { t } = useTranslation();
  const createGoal = useCreateGoal();
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<SubGoal | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [reminderFor, setReminderFor] = useState<SubGoal | null>(null);
  const [deleting, setDeleting] = useState<SubGoal | null>(null);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const value = title.trim();
    if (!value || createGoal.isPending) return;
    // Clear right away; the pending row below shows the step until the list catches up.
    setTitle("");
    createGoal.mutate({ title: value, parent_id: goal.id }, { onError: () => setTitle(value) });
  };

  const done = goal.subGoals.filter((s) => s.status === "completed").length;

  return (
    <SectionCard
      icon={<ListChecks className="size-4 text-primary" />}
      title={goal.metric === "milestone" ? t("goals.sub.milestones") : t("goals.sub.subGoals")}
      description={goal.subGoals.length ? t("goals.sub.doneOf", { done, total: goal.subGoals.length }) : t("goals.sub.optional")}
      action={
        <Button variant="ghost" size="icon-sm" onClick={() => setNewOpen(true)} aria-label={t("goals.sub.newWithDetails")} title={t("goals.sub.newWithDetails")}>
          <Plus className="size-4" />
        </Button>
      }
      contentClassName="pt-1"
    >
      <div className="divide-y divide-border/60">
        {goal.subGoals.map((sub) => (
          <SubGoalRow
            key={sub.id}
            sub={sub}
            goal={goal}
            onEdit={() => setEditing(sub)}
            onRemind={() => setReminderFor(sub)}
            onDelete={() => setDeleting(sub)}
          />
        ))}
        {createGoal.isPending && createGoal.variables?.parent_id === goal.id && (
          <div className="flex items-center gap-3 px-2 py-2.5 sm:px-3" aria-live="polite">
            <Spinner className="shrink-0 text-muted-foreground" />
            <p className="truncate text-sm text-muted-foreground">{createGoal.variables.title}</p>
          </div>
        )}
      </div>

      <form onSubmit={add} className="mt-1 flex items-center gap-3 px-2 py-1.5 sm:px-3">
        {createGoal.isPending ? (
          <Spinner className="shrink-0 text-muted-foreground" />
        ) : (
          <Plus className="size-4 shrink-0 text-muted-foreground" />
        )}
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("goals.sub.placeholder")}
          maxLength={120}
          aria-label={t("goals.sub.label")}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </form>

      <GoalFormDialog open={newOpen} onOpenChange={setNewOpen} parent={goal} />
      <GoalFormDialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} goal={editing} />
      <ReminderFormDialog
        open={!!reminderFor}
        onOpenChange={(o) => !o && setReminderFor(null)}
        defaults={reminderFor ? { title: reminderFor.title, link: { type: "goal", id: reminderFor.id, title: reminderFor.title } } : undefined}
      />
      {deleting && (
        <DeleteGoalDialog goal={deleting} open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)} onDeleted={() => setDeleting(null)} />
      )}
    </SectionCard>
  );
}
