import { useState } from "react";
import { Bell, Clock, MapPin, Repeat, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import ResponsiveModal, { ModalActions, ModalBody } from "@/components/shared/ResponsiveModal";
import AlertDialog from "@/components/shared/AlertDialog";
import { Button } from "@/components/ui/button";
import { useDeleteEvent } from "@/features/events/hooks/useEvents";
import { eventColor } from "@/features/events/lib/eventColors";
import { dayLabel, formatSpan, isHappening, remindLabel } from "@/features/events/lib/eventTime";
import type { CalendarEvent, EventOccurrence } from "@/features/events/types/event";
import { describeRepeat } from "@/features/reminders/lib/reminderTime";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Kept by the caller after closing, so the dialog doesn't empty while it animates out */
  occurrence: EventOccurrence | null;
  onEdit: (event: CalendarEvent) => void;
}

function Row({ icon: Icon, children }: { icon: typeof Clock; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Read-only view of one occurrence, with Edit (the whole series) and Delete. */
export function EventDetailsDialog({ open, onOpenChange, occurrence: o, onEdit }: Props) {
  const { t } = useTranslation();
  const remove = useDeleteEvent();
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (!o) return null;

  const start = new Date(o.occurrenceStart);
  const end = new Date(o.occurrenceEnd);
  const now = isHappening(start, end);
  const repeatText = describeRepeat(o);

  return (
    <>
      <ResponsiveModal
        open={open}
        onOpenChange={onOpenChange}
        description={t("events.detail.description")}
        title={
          <div className="flex items-start gap-2.5">
            <span className={cn("mt-1.5 size-3 shrink-0 rounded-full", eventColor(o.color).solid)} />
            <div className="min-w-0">
              <p className="text-lg font-semibold leading-snug wrap-break-word" dir="auto">{o.title}</p>
              {now && (
                <span className="mt-1 inline-block rounded-full bg-emerald-500/15 px-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {t("events.item.now")}
                </span>
              )}
            </div>
          </div>
        }
      >
        <ModalBody className="space-y-3 pb-4">
          <Row icon={Clock}>
            <p className="font-medium">{dayLabel(start)}</p>
            <p className="text-muted-foreground tabular-nums">{formatSpan(start, end, o.allDay)}</p>
          </Row>
          {repeatText && <Row icon={Repeat}>{repeatText}</Row>}
          {o.location && (
            <Row icon={MapPin}>
              <span dir="auto" className="wrap-break-word">{o.location}</span>
            </Row>
          )}
          {o.remindMinutes !== null && <Row icon={Bell}>{t("events.item.remindBefore", { label: remindLabel(o.remindMinutes) })}</Row>}
          {o.description && (
            <p dir="auto" className="whitespace-pre-wrap rounded-xl bg-muted/50 px-3 py-2.5 text-sm text-foreground/90 wrap-break-word">
              {o.description}
            </p>
          )}
        </ModalBody>
        <ModalActions
          submitLabel={t("common.edit")}
          onSubmit={() => onEdit(o)}
          onCancel={() => onOpenChange(false)}
          cancelLabel={t("common.close")}
          leading={
            <Button type="button" variant="destructive-soft" onClick={() => setConfirmDelete(true)}>
              <Trash2 /> {t("common.delete")}
            </Button>
          }
        />
      </ResponsiveModal>

      <AlertDialog
        open={confirmDelete}
        setOpen={setConfirmDelete}
        title={t("events.form.deleteTitle")}
        description={t(o.repeat !== "none" ? "events.form.deleteSeriesBody" : "events.form.deleteBody", { title: o.title })}
        acceptButtonText={t("common.delete")}
        AcceptButtonVariant="danger"
        onConfirm={() =>
          remove.mutate(o.id, {
            onSuccess: () => {
              toast.success(t("events.toast.deleted"));
              onOpenChange(false);
            },
          })
        }
      />
    </>
  );
}
