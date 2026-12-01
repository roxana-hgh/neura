import { Flame, Pencil, Trash2 } from "lucide-react";
import { format } from "date-fns";
import ResponsiveModal, { ModalBody } from "@/components/shared/ResponsiveModal";
import { Button } from "@/components/ui/button";
import { useHabits } from "@/features/habits/hooks/useHabits";
import { durationLabel, fromDayKey } from "@/features/habits/lib/habitDate";
import type { HabitActions } from "@/features/habits/components/HabitMenu";
import type { Habit } from "@/features/habits/types/habit";
import { useTranslation } from "react-i18next";

interface HabitListModalProps extends HabitActions {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function HabitRow({ habit, onEdit, onDelete }: { habit: Habit } & HabitActions) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-muted/50">
      <span className="size-3.5 shrink-0 rounded-full" style={{ backgroundColor: habit.color }} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{habit.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {t("habits.list.meta", { duration: durationLabel(habit.durationDays), date: format(fromDayKey(habit.startKey), "MMM d, yyyy") })}
        </p>
      </div>
      <span className="hidden items-center gap-1 text-xs tabular-nums text-muted-foreground sm:inline-flex" title={t("habits.list.bestCheckins")}>
        <Flame className="size-3.5 text-orange-500" /> {t("habits.streakDays", { count: habit.streak.best })} · {habit.totalCompleted}
      </span>
      <div className="flex shrink-0 items-center gap-1">
        <Button variant="ghost" size="icon-xs" onClick={() => onEdit(habit)} aria-label={t("habits.list.edit", { title: habit.title })}>
          <Pencil className="size-3.5" />
        </Button>
        <Button variant="ghost" size="icon-xs" onClick={() => onDelete(habit)} aria-label={t("habits.list.delete", { title: habit.title })}>
          <Trash2 className="size-3.5 text-destructive" />
        </Button>
      </div>
    </div>
  );
}

export function HabitListModal({ open, onOpenChange, onEdit, onDelete }: HabitListModalProps) {
  const { t } = useTranslation();
  const { data, isLoading } = useHabits("all", new Date());
  const active = data?.habits.filter((h) => !h.isArchived) ?? [];
  const archived = data?.habits.filter((h) => h.isArchived) ?? [];

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      mobileHeight="tall"
      title={<span className="text-lg font-semibold leading-none">{t("habits.list.title")}</span>}
      description={t("habits.list.title")}
      headerExtra={<p className="text-sm text-muted-foreground">{t("habits.list.archivedHint")}</p>}
    >
      <ModalBody className="space-y-4 sm:py-4">
          {isLoading && <p className="text-sm text-muted-foreground">{t("habits.list.loading")}</p>}
          {!isLoading && data?.habits.length === 0 && <p className="text-sm text-muted-foreground">{t("habits.list.none")}</p>}

          {[{ label: t("habits.list.active"), items: active }, { label: t("habits.list.archived"), items: archived }].map(
            ({ label, items }) =>
              items.length > 0 && (
                <section key={label} className="space-y-1">
                  <h4 className="px-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    {label} · {items.length}
                  </h4>
                  {items.map((habit) => (
                    <HabitRow key={habit.id} habit={habit} onEdit={onEdit} onDelete={onDelete} />
                  ))}
                </section>
              ),
          )}
      </ModalBody>
    </ResponsiveModal>
  );
}
