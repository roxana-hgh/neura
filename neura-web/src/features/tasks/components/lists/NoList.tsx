import { FolderPlus } from "lucide-react";
import AddNewList from "@/features/tasks/components/lists/AddNewList";
import EmptyState from "@/components/shared/EmptyState";
import { useTranslation } from "react-i18next";

function NoList() {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={FolderPlus}
      title={t("tasks.lists.noLists")}
      description={t("tasks.lists.noListsHint")}
      action={<AddNewList />}
    />
  );
}

export default NoList;
