import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import type { TaskList } from "@/features/tasks/types/task";
import { useTasksStore } from "@/features/tasks/stores/tasksStore";
import type { ListFormValues } from "@/features/tasks/schemas/list.schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import ListForm from "@/features/tasks/components/lists/ListForm";
import { useUpdateList } from "@/features/tasks/hooks/useTasks";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";


interface IProps {
  list: TaskList;
  // Optionally render a custom trigger instead of the default pencil button
  trigger?: React.ReactNode;
}

function EditList({ list, trigger }: IProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const queryClient = useQueryClient();
  const { mutate: updateList } = useUpdateList();
  const updateStore = useTasksStore((s) => s.updateList);

  const submitHandler = (data: ListFormValues) => {
    updateList(
      { id: list.id, values: data },
      {
        onSuccess: (updated) => {
          updateStore(list.id, updated);
          queryClient.invalidateQueries({ queryKey: ["task-lists"] });
          queryClient.setQueryData(["task-list", list.id], updated);

          setOpen(false);
          toast.success(t("tasks.lists.updated"))
        },
        onError: (error) => {
          console.error("Error updating list:", error);
          toast.error(t("tasks.lists.updateFailed"));  
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            aria-label={t("tasks.lists.edit")}
          >
            <Pencil className="w-4 h-4" />
          </Button>
        )}
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("tasks.lists.editTitle")}</DialogTitle>
          <DialogDescription>
            {t("tasks.lists.editDescription")}
          </DialogDescription>
        </DialogHeader>

        <ListForm
          initialValues={{
            name: list.name,
            color: list.color,
            description: list.description ?? "",
          }}
          onSubmit={submitHandler}
          submitLabel={t("common.saveChanges")}
        />
      </DialogContent>
    </Dialog>
  );
}

export default EditList;
