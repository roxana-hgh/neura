import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { CompletedFocusSession, FocusSessionTag } from "@/features/focus/types/focusSession";
import { useCreateFocusSession } from "@/features/focus/hooks/useFocusSessions";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import SessionFormFields from "@/features/focus/components/sessions/SessionFormFields";
import { defaultSessionName, formatDuration } from "@/features/focus/utils/time";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";

interface Props {
  pendingSession: CompletedFocusSession | null;
  /** The task it was for */
  defaultName?: string;
  onClose: () => void;
}

// Keyed by session, so the form starts fresh for every finished session
function SessionSaveDialog({ pendingSession, defaultName, onClose }: Props) {
  if (!pendingSession) return null;
  return <SessionSaveForm key={pendingSession.startTime.getTime()} pendingSession={pendingSession} defaultName={defaultName} onClose={onClose} />;
}

function SessionSaveForm({ pendingSession, defaultName, onClose }: Props & { pendingSession: CompletedFocusSession }) {
  const { t } = useTranslation();
  const [name, setName] = useState(() => defaultName ?? defaultSessionName(pendingSession.startTime));
  const [description, setDescription] = useState("");
  const [tag, setTag] = useState<FocusSessionTag | undefined>();
  const { mutate: createSession, isPending } = useCreateFocusSession();

  const handleSave = () => {
    createSession(
      {
        name: name.trim() || t("focus.fallbackName"),
        description: description.trim() || undefined,
        tag,
        duration: pendingSession.duration,
        startTime: pendingSession.startTime.toISOString(),
        endTime: pendingSession.endTime.toISOString(),
      },
      {
        onSuccess: () => { toast.success(t("focus.toast.logged")); onClose(); },
        onError: () => toast.error(t("focus.toast.saveFailed")),
      }
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("focus.session.complete")}</DialogTitle>
          <DialogDescription>
            {t("focus.session.completeBody", { duration: formatDuration(pendingSession.duration) })}
          </DialogDescription>
        </DialogHeader>
        <SessionFormFields name={name} onNameChange={setName} description={description} onDescriptionChange={setDescription} tag={tag} onTagChange={setTag} />
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isPending}>{t("focus.session.discard")}</Button>
          <Button onClick={handleSave} disabled={isPending}>{isPending ? t("focus.session.saving") : t("focus.session.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default SessionSaveDialog;