import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

interface ResponsiveModalProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Rendered with `asChild`; leave out for a controlled modal */
  trigger?: ReactNode;
  title: ReactNode;
  /** Kept for screen readers only */
  description?: string;
  /** Shown under the title (e.g. a goal badge) */
  headerExtra?: ReactNode;
  /**
   * How it looks on desktop: a centred `dialog` (short forms) or a `drawer`
   * from the right (a task you read and edit next to the list).
   * Phones always get a bottom sheet.
   */
  variant?: "dialog" | "drawer";
  /** Phone bottom sheet: fit the content, or fill most of the screen */
  mobileHeight?: "auto" | "tall";
  /** A click outside doesn't close it (forms: an unsaved draft is easy to lose) */
  preventOutsideClose?: boolean;
  className?: string;
  children: ReactNode;
}

/** Scrollable middle of a modal. Header and footer stay put, only this scrolls. */
export function ModalBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("custom-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-6", className)}
      {...props}
    />
  );
}

/** Fixed bottom bar for the actions. Keeps clear of the phone's home indicator. */
export function ModalFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "shrink-0 border-t border-border bg-background px-4 pt-3 sm:px-6",
        "pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        className,
      )}
      {...props}
    />
  );
}

interface ModalActionsProps {
  submitLabel: string;
  /** The mutation is running: shows a spinner and disables Save */
  busy?: boolean;
  disabled?: boolean;
  onCancel?: () => void;
  cancelLabel?: string;
  /** Give it for a plain button (no <form>); otherwise Save submits the surrounding form */
  onSubmit?: () => void;
  /** Left side of the bar, e.g. a Delete button when editing */
  leading?: ReactNode;
  tone?: "default" | "danger" | "outline";
  /** Cancel also on phones (confirmations, where ✕ isn't an obvious "no") */
  cancelOnMobile?: boolean;
  /** Show the Ctrl↵ hint on desktop (forms only) */
  hint?: boolean;
}

/** The app's one look for Save / Cancel at the bottom of a modal. */
export function ModalActions({
  submitLabel,
  busy,
  disabled,
  onCancel,
  cancelLabel = "Cancel",
  onSubmit,
  leading,
  tone = "default",
  cancelOnMobile = false,
  hint = !onSubmit,
}: ModalActionsProps) {
  return (
    <ModalFooter className="flex items-center gap-2">
      {leading && <div className="me-auto">{leading}</div>}
      <div className={cn("flex items-center gap-2", leading ? "" : "w-full justify-end")}>
        {onCancel && (
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            className={cn(
              "h-8 rounded-full px-3.5 text-xs font-medium text-muted-foreground hover:text-foreground",
              !cancelOnMobile && "hidden sm:inline-flex",
            )}
          >
            {cancelLabel}
          </Button>
        )}
        <Button
          type={onSubmit ? "button" : "submit"}
          onClick={onSubmit}
          disabled={busy || disabled}
          variant={tone === "outline" ? "outline" : "default"}
          className={cn(
            "h-9 gap-1.5 rounded-full px-5 text-xs font-semibold shadow-sm transition-all active:scale-[0.97] sm:h-8 sm:min-w-24",
            !leading && (cancelOnMobile && onCancel ? "" : "flex-1 sm:flex-none"),
            tone === "default" && "shadow-primary/25 hover:shadow-md hover:shadow-primary/30",
            tone === "danger" && "bg-red-500 text-white shadow-red-500/25 hover:bg-red-600 hover:shadow-md",
          )}
        >
          {busy ? (
            <Spinner className="size-3.5" />
          ) : (
            <>
              {tone !== "danger" && <Check className="size-3.5" strokeWidth={2.5} />}
              {submitLabel}
              {hint && (
                <kbd className="ms-1 hidden rounded bg-primary-foreground/20 px-1 py-px font-sans text-[10px] font-medium sm:inline">
                  Ctrl↵
                </kbd>
              )}
            </>
          )}
        </Button>
      </div>
    </ModalFooter>
  );
}

/**
 * One modal API, three looks: centred dialog or right drawer on desktop,
 * bottom sheet on phones. `children` fill a flex column below the header, so a
 * form can lay out its own `ModalBody` + `ModalFooter`.
 */
function ResponsiveModal({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  headerExtra,
  variant = "dialog",
  mobileHeight = "auto",
  preventOutsideClose = false,
  className,
  children,
}: ResponsiveModalProps) {
  const isMobile = useIsMobile();
  const asSheet = isMobile || variant === "drawer";

  const guard = preventOutsideClose
    ? { onPointerDownOutside: (e: Event) => e.preventDefault() }
    : {};

  const header = (
    <>
      {/* ps/pe leave room for the close button */}
      <div className="min-w-0 pe-8">{title}</div>
      {headerExtra}
    </>
  );

  if (!asSheet) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
        <DialogContent
          className={cn("flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-lg", className)}
          {...guard}
        >
          <DialogHeader className="shrink-0 gap-1 px-6 pt-6 pb-3">
            <DialogTitle asChild>
              <div>{header}</div>
            </DialogTitle>
            <DialogDescription className="sr-only">{description ?? "Dialog"}</DialogDescription>
          </DialogHeader>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {trigger && <SheetTrigger asChild>{trigger}</SheetTrigger>}
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className={cn(
          "gap-0 p-0",
          isMobile
            ? cn("rounded-t-2xl", mobileHeight === "tall" ? "h-[92dvh]" : "max-h-[92dvh]")
            : "w-full sm:max-w-md",
          className,
        )}
        {...guard}
      >
        <SheetHeader className="shrink-0 gap-1 px-4 pt-5 pb-3 sm:px-6">
          <SheetTitle asChild>
            <div>{header}</div>
          </SheetTitle>
          <SheetDescription className="sr-only">{description ?? "Panel"}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

export default ResponsiveModal;
