import { CheckCheck, Plus } from "lucide-react";
import AddNewTask from "@/features/tasks/components/AddTask";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

interface Iprops {
  title?: string;
  description?: string;
  defaultListId?: string | number | null;
  initialDueDate?: Date;
}

function NoTasks({
  title,
  description,
  defaultListId,
  initialDueDate,
}: Iprops) {
  const { t } = useTranslation();
  return (
    <EmptyState
      compact
      icon={CheckCheck}
      title={title ?? t("tasks.empty.title")}
      description={description ?? t("tasks.empty.description")}
      action={
        <AddNewTask
          defaultListId={defaultListId}
          initialDueDate={initialDueDate}
          trigger={

            <Button variant="outline" type="button" size="sm">
              <Plus /> {t("tasks.form.addTask")}
            </Button>
          }
        />
      }
    />
  );
}

export default NoTasks;
