import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import ResponsiveModal from "@/components/shared/ResponsiveModal";
import TaskForm from "@/features/tasks/components/TaskForm";
import type { TaskFormValues } from "@/features/tasks/schemas/task.schema";
import type { Task } from "@/features/tasks/types/task";
import { useUpdateTask } from "@/features/tasks/hooks/useTasks";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";

interface IProps {
  task: Task;
  // Optionally render a custom trigger instead of the default pencil button
  trigger?: React.ReactNode;
}

function EditTask({ task, trigger }: IProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const { mutate: updateTask, isPending } = useUpdateTask();

  const submitHandler = (data: TaskFormValues) => {
    updateTask(
      { id: task.id, values: data },
      {
        onSuccess: () => {
          toast.success(t("tasks.toast.updated"));
          setOpen(false);
        },
        onError: (error) => {
          toast.error(t("tasks.toast.updateError", { message: error.message }));
        },
      },
    );
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={setOpen}
      title={<span className="text-lg font-semibold leading-none">{t("tasks.form.editTitle")}</span>}
      description={t("tasks.form.editDescription")}
      preventOutsideClose
      trigger={
        trigger ?? (
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label={t("tasks.form.editTitle")}
          >
            <Pencil className="w-4 h-4 text-muted-foreground" />
          </Button>
        )
      }
    >
      <TaskForm
        initialValues={{
          title: task.title,
          priority: task.priority,
          description: task.description,
          due_date: task.due_date,
          due_time: task.due_time,
          list_id: task.list_id,
          tags: task.tags,
          repeat: task.repeat,
          repeat_interval: task.repeat_interval,
          repeat_weekdays: task.repeat_weekdays,
          repeat_until: task.repeat_until,
        }}
        onSubmit={submitHandler}
        submitLabel={t("common.saveChanges")}
        isPending={isPending}
        onCancel={() => setOpen(false)}
      />
    </ResponsiveModal>
  );
}

export default EditTask;
