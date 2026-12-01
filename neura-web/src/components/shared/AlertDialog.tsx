
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
  description = "Are You Sure?",
  onConfirm,
  onCancel,
  acceptButtonText = "Accept",
  cancelButtonText = "Cancel",
  AcceptButtonVariant = "primary",
  open,
  setOpen,
}: Iprops) {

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
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancelHandler}>
            {cancelButtonText}
          </Button>
          <Button
            autoFocus
            variant={AcceptButtonVariant === "danger" ? "destructive" : "default"}
            onClick={onAcceptHandler}
          >
            {acceptButtonText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AlertDialog;
