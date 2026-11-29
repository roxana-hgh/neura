import { useState } from "react";
import TaskForm from "@/features/tasks/components/TaskForm";
import { Plus } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import ResponsiveModal from "@/components/shared/ResponsiveModal";
import type { TaskFormValues } from "@/features/tasks/schemas/task.schema";
import { useCreateTask } from "@/features/tasks/hooks/useTasks";
import { toast } from "@/lib/toast";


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
  const [openModal, setOpenModal] = useState(false);

  const { mutate: createTask, isPending } = useCreateTask();

  const handleSubmit = (values: TaskFormValues) => {
    createTask(values, {
      onSuccess: () => {
        setOpenModal(false);
        toast.success("Task created successfully!");
      },
      onError: (error) => {
        toast.error(`Error creating task: ${error.message}`);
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
      title={<span className="text-lg font-semibold leading-none">New task</span>}
      description="Add a new task"
      preventOutsideClose
      trigger={
        trigger ?? (
          <Button type="button" size={isSmall ? "xs" : "sm"} variant="outline">
            <span className={`hidden sm:block  ${isSmall ? "text-xs" : "text-sm"}`}>Add Task</span> <Plus className="size-3.5" />
          </Button>
        )
      }
    >
      <TaskForm
        defaultListId={defaultListId}
        onSubmit={handleSubmit}
        initialValues={initialValues}
        submitLabel="Add task"
        isPending={isPending}
        onCancel={() => setOpenModal(false)}
      />
    </ResponsiveModal>
  );
}

export default AddNewTask;
