/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { useTasksStore } from "@/features/tasks/stores/tasksStore";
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
import { useCreateList } from "@/features/tasks/hooks/useTasks";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";

interface Iprops {
  iconOnlyTrigger?: boolean;
  isSmall?: boolean;
  /** Custom trigger element (replaces the default button) */
  trigger?: ReactNode;
}

function AddNewList({ iconOnlyTrigger, isSmall = false, trigger }: Iprops) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const addList = useTasksStore((s) => s.addList);
  const { mutate: createList } = useCreateList();

  const handleSubmit = (values: any) => {
    createList(values, {
      onSuccess: (list) => {
        addList(list);
        setOpen(false);
        toast.success(t("tasks.lists.created"));
      },
      onError: (error) => {
        toast.error(t("tasks.lists.createError", { message: error.message }));
      }
    });
  };



  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (iconOnlyTrigger ? (
          <Button asChild type="button" size="icon-xs" variant="link">
            <Plus size={12} />
          </Button>
        ) : (
          <Button type="button" size={isSmall ? "xs" : "sm"}>
            <Plus /> {t("tasks.lists.newList")}
          </Button>
        ))}
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("tasks.lists.newTitle")}</DialogTitle>
          <DialogDescription>
            {t("tasks.lists.newDescription")}
          </DialogDescription>
        </DialogHeader>

        <ListForm onSubmit={handleSubmit} submitLabel={t("tasks.lists.create")} />
      </DialogContent>
    </Dialog>
  );
}

export default AddNewList;
