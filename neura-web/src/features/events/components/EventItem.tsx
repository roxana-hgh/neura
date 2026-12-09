import { useState } from "react";
import { format } from "date-fns";
import { Bell, Clock, MapPin, MoreHorizontal, Pencil, Repeat, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import AlertDialog from "@/components/shared/AlertDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDeleteEvent } from "@/features/events/hooks/useEvents";
import { eventColor } from "@/features/events/lib/eventColors";
import { formatSpan, isHappening, remindLabel } from "@/features/events/lib/eventTime";
import type { CalendarEvent } from "@/features/events/types/event";
import { describeRepeat } from "@/features/reminders/lib/reminderTime";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface EventItemProps {
  event: CalendarEvent;
  onEdit: (event: CalendarEvent) => void;
  /** Past tab: show the date and dim the row */
  past?: boolean;
}

export function EventItem({ event: e, onEdit, past = false }: EventItemProps) {
  const { t } = useTranslation();
  const remove = useDeleteEvent();
  const [confirmDelete, setConfirmDelete] = useState(false);

  // upcoming rows show the occurrence that's on or next; past rows the (first) one
  const start = new Date(e.nextStart ?? e.startAt);
  const end = new Date(e.nextEnd ?? e.endAt);
  const now = !past && isHappening(start, end);
  const repeatText = describeRepeat(e);

  return (
    <div className={cn("group flex items-stretch gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/40 sm:px-3", past && "opacity-70")}>
      <span className={cn("w-1 shrink-0 rounded-full", eventColor(e.color).solid)} aria-hidden />

      <button type="button" onClick={() => onEdit(e)} className="min-w-0 flex-1 cursor-pointer text-start">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium" dir="auto">{e.title}</p>
          {now && (
            <span className="shrink-0 rounded-full bg-emerald-500/15 px-1.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              {t("events.item.now")}
            </span>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="size-3" />
            {past && `${format(start, "MMM d, yyyy")} · `}
            {formatSpan(start, end, e.allDay)}
          </span>
          {e.location && (
            <span className="inline-flex min-w-0 max-w-56 items-center gap-1">
              <MapPin className="size-3 shrink-0" /><span className="truncate" dir="auto">{e.location}</span>
            </span>
          )}
          {repeatText && <span className="inline-flex items-center gap-1"><Repeat className="size-3" />{repeatText}</span>}
          {!past && e.remindMinutes !== null && (
            <span className="inline-flex items-center gap-1" title={t("events.item.remindBefore", { label: remindLabel(e.remindMinutes) })}>
              <Bell className="size-3" />{remindLabel(e.remindMinutes)}
            </span>
          )}
        </div>
      </button>

      <div className="flex shrink-0 items-center sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={t("events.item.moreActions")} className="text-muted-foreground">
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-40">
            <DropdownMenuItem onSelect={() => onEdit(e)}><Pencil /> {t("common.edit")}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
              <Trash2 /> {t("common.delete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <AlertDialog
        open={confirmDelete}
        setOpen={setConfirmDelete}
        title={t("events.form.deleteTitle")}
        description={t(e.repeat !== "none" ? "events.form.deleteSeriesBody" : "events.form.deleteBody", { title: e.title })}
        acceptButtonText={t("common.delete")}
        AcceptButtonVariant="danger"
        onConfirm={() => remove.mutate(e.id, { onSuccess: () => toast.success(t("events.toast.deleted")) })}
      />
    </div>
  );
}
