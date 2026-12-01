import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import ResponsiveModal, { ModalActions, ModalBody } from "@/components/shared/ResponsiveModal";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateGoalTask } from "@/features/goals/hooks/useGoals";
import { goalTaskFormSchema, type GoalTaskFormValues } from "@/features/goals/schemas/goal.schema";
import type { GoalTask } from "@/features/goals/types/goal";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n/i18n";

const PRIORITIES = [
  { value: "high", get label() { return i18n.t("tasks.priority.high"); }, dot: "bg-rose-500" },
  { value: "medium", get label() { return i18n.t("tasks.priority.medium"); }, dot: "bg-amber-500" },
  { value: "low", get label() { return i18n.t("tasks.priority.low"); }, dot: "bg-sky-500" },
] as const;

const toValues = (task: GoalTask | null): GoalTaskFormValues => ({
  title: task?.title ?? "",
  description: task?.description ?? "",
  priority: task?.priority ?? "medium",
  // due dates are stored as UTC midnight of the picked day
  dueDate: task?.dueDate ? task.dueDate.slice(0, 10) : "",
  showInTasks: task?.showInTasks ?? false,
});

/** Edits a task from the goal page: title, notes, due date, priority and whether it also shows in Tasks. */
export function GoalTaskDialog({ goalId, task, open, onOpenChange }: {
  goalId: string;
  task: GoalTask | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const update = useUpdateGoalTask();
  const { register, control, handleSubmit, reset, formState: { errors, isDirty } } = useForm<GoalTaskFormValues>({
    resolver: zodResolver(goalTaskFormSchema),
    defaultValues: toValues(task),
  });

  useEffect(() => {
    if (open) reset(toValues(task));
  }, [open, task, reset]);

  const submit = (values: GoalTaskFormValues) => {
    if (!task) return;
    if (!isDirty) {
      onOpenChange(false);
      return;
    }
    update.mutate(
      {
        goalId,
        taskId: task.id,
        title: values.title,
        description: values.description.trim() || null,
        priority: values.priority,
        due_date: values.dueDate || null,
        show_in_tasks: values.showInTasks,
      },
      {
        onSuccess: () => {
          toast.success(t("goals.toast.taskSaved"));
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      preventOutsideClose
      title={<span className="text-lg font-semibold leading-none">{t("goals.taskDialog.title")}</span>}
      description={t("goals.taskDialog.description")}
      headerExtra={<p className="text-sm text-muted-foreground">{t("goals.taskDialog.description")}</p>}
    >
      <form onSubmit={handleSubmit(submit)} className="flex min-h-0 flex-1 flex-col">
        <ModalBody className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="goal-task-title">{t("goals.taskDialog.name")}</Label>
            <Input id="goal-task-title" dir="auto" maxLength={100} {...register("title")} />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal-task-description">{t("goals.taskDialog.notes")}</Label>
            <Textarea
              id="goal-task-description"
              dir="auto"
              rows={3}
              maxLength={1000}
              placeholder={t("goals.taskDialog.notesPlaceholder")}
              {...register("description")}
            />
            {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="goal-task-due">{t("goals.taskDialog.dueDate")}</Label>
              <Input id="goal-task-due" type="date" {...register("dueDate")} />
              {errors.dueDate && <p className="text-xs text-destructive">{errors.dueDate.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="goal-task-priority">{t("goals.taskDialog.priority")}</Label>
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="goal-task-priority" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITIES.map((p) => (
                        <SelectItem key={p.value} value={p.value}>
                          <span className={`size-2 rounded-full ${p.dot}`} /> {p.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <Controller
            control={control}
            name="showInTasks"
            render={({ field }) => (
              <Label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-3 font-normal">
                <Checkbox className="mt-0.5" checked={field.value} onCheckedChange={(c) => field.onChange(!!c)} />
                <span className="space-y-0.5">
                  <span className="block text-sm">{t("goals.taskDialog.showInTasks")}</span>
                  <span className="block text-xs text-muted-foreground">{t("goals.taskDialog.showInTasksHint")}</span>
                </span>
              </Label>
            )}
          />
        </ModalBody>

        <ModalActions submitLabel={t("common.save")} busy={update.isPending} onCancel={() => onOpenChange(false)} />
      </form>
    </ResponsiveModal>
  );
}
