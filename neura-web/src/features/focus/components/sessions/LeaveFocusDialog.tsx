import type { Blocker } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCreateFocusSession } from "@/features/focus/hooks/useFocusSessions";
import type { FocusTimerControls } from "@/features/focus/hooks/useFocusTimer";
import { defaultSessionName, formatDuration } from "@/features/focus/utils/time";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";

interface Props {
  blocker: Blocker;
  timer: FocusTimerControls;
  /** The task it was for */
  defaultName?: string;
}

/** Shown when the user navigates away from /focus while a session is in progress. */
function LeaveFocusDialog({ blocker, timer, defaultName }: Props) {
  const { t } = useTranslation();
  const { mutateAsync: createSession, isPending } = useCreateFocusSession();
  const open = blocker.state === "blocked";
  const canSave = timer.elapsedSeconds > 0 && timer.startTime !== null;

  const stay = () => blocker.reset?.();

  const saveAndLeave = async () => {
    if (!timer.startTime) return;
    try {
      await createSession({
        name: defaultName ?? defaultSessionName(timer.startTime),
        duration: timer.elapsedSeconds,
        startTime: timer.startTime.toISOString(),
        endTime: new Date().toISOString(),
      });
      toast.success(t("focus.toast.logged"));
      blocker.proceed?.();
    } catch {
      toast.error(t("focus.toast.saveFailed"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !isPending && stay()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("focus.leave.title")}</DialogTitle>
          <DialogDescription>
            {t("focus.leave.body")}
            {canSave && t("focus.leave.focusedSoFar", { duration: formatDuration(timer.elapsedSeconds) })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="destructive-soft" className="sm:me-auto" disabled={isPending} onClick={() => blocker.proceed?.()}>
            Discard & leave
          </Button>
          {canSave && (
            <Button variant="outline" disabled={isPending} onClick={saveAndLeave}>
              {isPending ? t("focus.leave.saving") : t("focus.leave.saveLeave")}
            </Button>
          )}
          <Button autoFocus disabled={isPending} onClick={stay}>
            {t("focus.leave.keep")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default LeaveFocusDialog;
