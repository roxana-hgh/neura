
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

interface Iprops {
  title?: string;
  description?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  acceptButtonText?: string;
  cancelButtonText?: string;
  AcceptButtonVariant?: "primary" | "danger";
  open: boolean;
  setOpen: (state: boolean) => void
}

function AlertDialog({
  title = "",
  description,
  onConfirm,
  onCancel,
  acceptButtonText,
  cancelButtonText,
  AcceptButtonVariant = "primary",
  open,
  setOpen,
}: Iprops) {
  const { t } = useTranslation();

  const onAcceptHandler = () => {
    setOpen(false);
    onConfirm();
  };

  const onCancelHandler = () => {
    setOpen(false);
    onCancel?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-sm" showCloseButton={false}>
        <DialogHeader>
          {title && <DialogTitle>{title}</DialogTitle>}
          <DialogDescription>{description ?? t("common.areYouSure")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancelHandler}>
            {cancelButtonText ?? t("common.cancel")}
          </Button>
          <Button
            autoFocus
            variant={AcceptButtonVariant === "danger" ? "destructive" : "default"}
            onClick={onAcceptHandler}
          >
            {acceptButtonText ?? t("common.accept")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AlertDialog;
