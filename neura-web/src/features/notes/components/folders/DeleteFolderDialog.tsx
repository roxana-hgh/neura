import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useDeleteNoteFolder } from "@/features/notes/hooks/useNoteFolders";
import type { NoteFolder } from "@/features/notes/types/note";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";

interface DeleteFolderDialogProps {
  folder: NoteFolder | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

/** Deleting a folder keeps its notes (they become unfiled) unless the user deletes them too. */
export default function DeleteFolderDialog({ folder, onOpenChange, onDeleted }: DeleteFolderDialogProps) {
  const { t } = useTranslation();
  const remove = useDeleteNoteFolder();
  const count = folder?.noteCount ?? 0;

  const run = (deleteNotes: boolean) => {
    if (!folder) return;
    remove.mutate(
      { id: folder.id, deleteNotes },
      {
        onSuccess: () => {
          toast.success(deleteNotes ? t("notes.toast.folderAndNotesDeleted") : t("notes.toast.folderDeleted"));
          onDeleted?.();
          onOpenChange(false);
        },
      }
    );
  };

  return (
    <Dialog open={!!folder} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("notes.folders.deleteTitle", { name: folder?.name })}</DialogTitle>
          <DialogDescription>
            {count === 0
              ? t("notes.folders.empty")
              : t("notes.folders.hasNotes", { count })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" className="sm:me-auto" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          {count > 0 && (
            <Button type="button" variant="destructive-soft" disabled={remove.isPending} onClick={() => run(true)}>
              {t("notes.folders.deleteNotesToo")}
            </Button>
          )}
          <Button type="button" variant="destructive" disabled={remove.isPending} onClick={() => run(false)}>
            {count > 0 ? t("notes.folders.deleteKeepNotes") : t("notes.folders.deleteFolder")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
