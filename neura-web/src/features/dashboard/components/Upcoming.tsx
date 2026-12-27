import { useState } from "react";
import { format } from "date-fns";
import { Bell, CalendarDays, CalendarRange, Check, Flag, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import SectionCard from "@/components/shared/SectionCard";
import { cn } from "@/lib/utils";
import LoadError from "@/features/dashboard/components/LoadError";
import RowSkeleton from "@/features/dashboard/components/RowSkeleton";
import type { LoadState } from "@/features/dashboard/hooks/useDashboardAgenda";
import { isWholeDayOn, type UpcomingItem } from "@/features/dashboard/utils/agenda";
import { FOCUS_RING } from "@/features/dashboard/utils/styles";
import { formatClock } from "@/features/events/lib/eventTime";
import type { EventOccurrence } from "@/features/events/types/event";
import { ReminderFormDialog } from "@/features/reminders/components/ReminderFormDialog";
import { useCompleteReminder } from "@/features/reminders/hooks/useReminders";
import type { Reminder } from "@/features/reminders/types/reminder";
import type { Task } from "@/features/tasks/types/task";

const MAX_ROWS = 5;
const ICONS = { event: CalendarDays, task: Flag, reminder: Bell };

interface RowProps {
  item: UpcomingItem;
  onOpen: () => void;
}

function Row({ item, onOpen }: RowProps) {
  const { t } = useTranslation();
  const complete = useCompleteReminder();
  const [completing, setCompleting] = useState(false);
  const Icon = ICONS[item.kind];
  const title = item.kind === "event" ? item.occurrence.title : item.kind === "task" ? item.task.title : item.reminder.title;
  const missed = item.kind === "reminder" && item.missed;

  const timed = item.kind === "event" ? !isWholeDayOn(item.occurrence, item.at) : item.kind === "task" ? !!item.task.due_time : true;
  const day = item.group === "today" || item.group === "tomorrow" ? t(`dashboard.upcoming.${item.group}`) : format(item.at, "EEE, MMM d");
  const meta = [item.group === "waiting" && t("dashboard.upcoming.waiting"), day, timed && formatClock(item.at)].filter(Boolean).join(" · ");

  return (
    <li className="flex items-center gap-1 rounded-lg transition-colors hover:bg-muted/50">
      <button type="button" onClick={onOpen} className={cn("flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-start", FOCUS_RING)}>
        <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-sm font-medium", completing && "text-muted-foreground")}>
            <bdi className={cn(completing && "strike-draw")}>{title}</bdi>
          </span>
          <span className={cn("block truncate text-xs", missed ? "text-warning" : "text-muted-foreground")}>
            <span className="sr-only">{t(`dashboard.upcoming.kind.${item.kind}`)}, </span>
            {meta}
          </span>
        </span>
      </button>
      {item.kind === "reminder" && (
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={completing}
          onClick={() => {
            setCompleting(true);
            complete.mutate({ id: item.reminder.id }, { onError: () => setCompleting(false) });
          }}
          aria-label={t("dashboard.upcoming.markDone", { title })}
          title={t("common.done")}
          className={cn("me-1 text-muted-foreground max-sm:size-9", completing && "done-pop")}
        >
          <Check />
        </Button>
      )}
    </li>
  );
}

interface Props {
  items: UpcomingItem[];
  /** One per source it's made from */
  states: LoadState[];
  onOpenTask: (task: Task) => void;
  onOpenEvent: (occurrence: EventOccurrence) => void;
  className?: string;
}

/** What's coming, in order: reminders still waiting, today's, then events, deadlines and reminders of the next month. */
export default function Upcoming({ items, states, onOpenTask, onOpenEvent, className }: Props) {
  const { t } = useTranslation();
  const [showAll, setShowAll] = useState(false);
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [creating, setCreating] = useState(false);
  const failed = states.filter((s) => s.failed);
  const visible = showAll ? items : items.slice(0, MAX_ROWS);
  const more = items.length - MAX_ROWS;

  const open = (item: UpcomingItem) => {
    if (item.kind === "event") onOpenEvent(item.occurrence);
    else if (item.kind === "task") onOpenTask(item.task);
    else setEditing(item.reminder);
  };

  return (
    <SectionCard
      icon={<CalendarRange className="size-4 text-muted-foreground" />}
      title={t("dashboard.upcoming.title")}
      action={
        <Button variant="ghost" size="icon-sm" onClick={() => setCreating(true)} aria-label={t("dashboard.upcoming.newReminder")} title={t("dashboard.upcoming.newReminder")} className="-my-0.5 text-muted-foreground max-sm:-my-1.5 max-sm:size-9">
          <Plus />
        </Button>
      }
      className={className}
      contentClassName="px-2 pt-1.5 pb-2.5"
    >
      {states.some((s) => s.loading) ? (
        <div className="px-2 pt-1.5"><RowSkeleton rows={4} className="h-9" /></div>
      ) : (
        <>
          {failed.length > 0 && <div className="px-2 pb-1"><LoadError onRetry={() => failed.forEach((s) => s.retry())} /></div>}
          {!items.length && !failed.length && <p className="px-2 py-2 text-sm text-pretty text-muted-foreground">{t("dashboard.upcoming.empty")}</p>}
          {/* the day is on each row: headings for one or two rows each made the card twice as tall */}
          <ul>{visible.map((item) => <Row key={item.key} item={item} onOpen={() => open(item)} />)}</ul>
          {more > 0 && (
            <button type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className={cn("mt-1 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground", FOCUS_RING)}>
              {showAll ? t("dashboard.chips.showLess") : t("dashboard.upcoming.showAll", { count: items.length })}
            </button>
          )}
        </>
      )}
      <ReminderFormDialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} reminder={editing} />
      <ReminderFormDialog open={creating} onOpenChange={setCreating} />
    </SectionCard>
  );
}
