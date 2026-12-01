import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useIsMobile } from "@/hooks/use-mobile";
import { useLanguage } from "@/hooks/useLanguage";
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

/** Fixed bottom row for the actions, under a hairline (like `DialogFooter`). Keeps clear of the phone's home indicator. */
export function ModalFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "shrink-0 border-t border-border/70 bg-background px-4 pt-3 sm:px-6",
        "pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-3.5",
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
  cancelLabel,
  onSubmit,
  leading,
  tone = "default",
  cancelOnMobile = false,
  hint = !onSubmit,
}: ModalActionsProps) {
  const { t } = useTranslation();
  const showCancel = !!onCancel;
  // phones: the primary action fills the bar unless something sits next to it
  const fillOnMobile = !leading && !(cancelOnMobile && showCancel);

  return (
    <ModalFooter className="flex items-center gap-2">
      {leading && <div className="me-auto flex items-center gap-1">{leading}</div>}
      <div className={cn("flex items-center gap-2", !leading && "w-full justify-end")}>
        {showCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className={cn("max-sm:h-9", cancelOnMobile ? "max-sm:flex-1" : "hidden sm:inline-flex")}
          >
            {cancelLabel ?? t("common.cancel")}
          </Button>
        )}
        <Button
          type={onSubmit ? "button" : "submit"}
          onClick={onSubmit}
          disabled={busy || disabled}
          aria-busy={busy || undefined}
          variant={tone === "danger" ? "destructive" : tone === "outline" ? "outline" : "default"}
          className={cn(
            "sm:min-w-20 max-sm:h-9",
            fillOnMobile && "max-sm:flex-1",
            cancelOnMobile && showCancel && "max-sm:flex-1",
          )}
        >
          {busy && <Spinner className="size-3" />}
          {submitLabel}
          {hint && !busy && (
            <kbd
              className={cn(
                "-me-1.5 hidden rounded-full px-1.5 py-px font-sans text-[10px] font-medium sm:inline",
                tone === "outline"
                  ? "bg-muted text-muted-foreground"
                  : tone === "danger"
                    ? "bg-white/20 text-white/85"
                    : "bg-primary-foreground/15 text-primary-foreground/75",
              )}
            >
              Ctrl ↵
            </kbd>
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
  const { t } = useTranslation();
  const { isRtl } = useLanguage();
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
            <DialogDescription className="sr-only">{description ?? t("common.dialog")}</DialogDescription>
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
        side={isMobile ? "bottom" : isRtl ? "left" : "right"}
        className={cn(
          "gap-0 p-0",
          isMobile
            ? cn("rounded-t-3xl", mobileHeight === "tall" ? "h-[92dvh]" : "max-h-[92dvh]")
            : "w-full sm:max-w-md",
          className,
        )}
        {...guard}
      >
        <SheetHeader className="shrink-0 gap-1 px-4 pt-5 pb-3 sm:px-6">
          <SheetTitle asChild>
            <div>{header}</div>
          </SheetTitle>
          <SheetDescription className="sr-only">{description ?? t("common.panel")}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

export default ResponsiveModal;
