import { useState } from "react";
import TaskForm from "@/features/tasks/components/TaskForm";
import { Plus } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import ResponsiveModal from "@/components/shared/ResponsiveModal";
import type { TaskFormValues } from "@/features/tasks/schemas/task.schema";
import { useCreateTask } from "@/features/tasks/hooks/useTasks";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";


interface IProps {
  // Pass the current list's id when rendering this button inside a list page.
  // Leave undefined (or don't pass it) on the "All Tasks" page.
  defaultListId?: string | number | null;
  initialDueDate?: Date;
  isSmall?: boolean;
  // Custom trigger element (replaces the default "Add Task" button)
  trigger?: React.ReactNode;
}

function AddNewTask({ defaultListId, initialDueDate, isSmall = false, trigger }: IProps) {
  const { t } = useTranslation();
  const [openModal, setOpenModal] = useState(false);

  const { mutate: createTask, isPending } = useCreateTask();

  const handleSubmit = (values: TaskFormValues) => {
    createTask(values, {
      onSuccess: () => {
        setOpenModal(false);
        toast.success(t("tasks.toast.created"));
      },
      onError: (error) => {
        toast.error(t("tasks.toast.createError", { message: error.message }));
      },
    });
  };

  // Convert Date → "YYYY-MM-DD" string that TaskForm expects.
  // Format in local time: toISOString() would shift to the previous day in UTC+ zones.
  const initialValues = initialDueDate
    ? { due_date: format(initialDueDate, "yyyy-MM-dd") }
    : undefined;

  return (
    <ResponsiveModal
      open={openModal}
      onOpenChange={setOpenModal}
      title={<span className="text-lg font-semibold leading-none">{t("tasks.form.newTitle")}</span>}
      description={t("tasks.form.newDescription")}
      preventOutsideClose
      trigger={
        trigger ?? (
          <Button type="button" size={isSmall ? "xs" : "sm"} variant="outline">
            <span className={`hidden sm:block  ${isSmall ? "text-xs" : "text-sm"}`}>{t("tasks.form.addTaskButton")}</span> <Plus className="size-3.5" />
          </Button>
        )
      }
    >
      <TaskForm
        defaultListId={defaultListId}
        onSubmit={handleSubmit}
        initialValues={initialValues}
        submitLabel={t("tasks.form.addTask")}
        isPending={isPending}
        onCancel={() => setOpenModal(false)}
      />
    </ResponsiveModal>
  );
}

export default AddNewTask;
