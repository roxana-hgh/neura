import { Link } from "react-router-dom";
import { differenceInMinutes } from "date-fns";
import { Bell, CalendarClock, Check, CircleCheck, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { PRESSABLE, TYPE } from "@/features/dashboard/utils/styles";
import type { Timeline, TimelineItem } from "@/features/dashboard/utils/agenda";
import { formatClock, isHappening } from "@/features/events/lib/eventTime";
import { eventColor } from "@/features/events/lib/eventColors";
import type { EventOccurrence } from "@/features/events/types/event";
import type { Task } from "@/features/tasks/types/task";
import { PRIORITY_STYLES } from "@/features/tasks/utils/calendar";

interface Props {
  timeline: Timeline;
  now: Date;
  isLoading: boolean;
  onOpenTask: (task: Task) => void;
  onOpenEvent: (occurrence: EventOccurrence) => void;
}

function itemTitle(item: TimelineItem) {
  if (item.kind === "event") return item.occurrence.title;
  if (item.kind === "task") return item.task.title;
  return item.reminder.title;
}

const PANEL = "flex min-w-0 items-center gap-3 rounded-xl bg-muted/50 px-3 py-2 sm:py-2.5";

/** The hero's focus: what's on right now, or the next thing on the clock today. */
export default function NowNext({ timeline, now, isLoading, onOpenTask, onOpenEvent }: Props) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <div className={PANEL}>
        <div className="size-9 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-16 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-4 w-3/5 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        </div>
      </div>
    );
  }

  const live = timeline.items.find((i) => i.kind === "event" && isHappening(i.start, i.end, now));
  const next = timeline.items.find((i) => i.start > now && i !== live && !(i.kind === "task" && i.task.completed));
  const item = live ?? next;

  if (!item) {
    return (
      <div className={PANEL}>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-card text-muted-foreground">
          <CircleCheck className="size-4.5" />
        </span>
        <div className="min-w-0">
          <p className={TYPE.label}>{t("dashboard.today.nextUp")}</p>
          <p className="truncate text-[13px] font-medium text-muted-foreground">{t("dashboard.today.nothingNext")}</p>
        </div>
      </div>
    );
  }

  const minutes = Math.max(1, differenceInMinutes(item.start, now, { roundingMethod: "ceil" }));
  const when = live
    ? t("dashboard.today.until", { time: formatClock(item.end) })
    : minutes < 60
      ? t("dashboard.today.inMinutes", { count: minutes })
      : t("dashboard.today.at", { time: formatClock(item.start) });

  const tile =
    item.kind === "event"
      ? eventColor(item.occurrence.color).chip
      : item.kind === "task"
        ? "bg-card text-foreground"
        : "bg-amber-500/12 text-amber-600 dark:text-amber-400";
  const Icon = item.kind === "reminder" ? Bell : item.kind === "task" ? Check : CalendarClock;

  const body = (
    <>
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", tile)}>
        <Icon className="size-4.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("flex items-center gap-1.5", TYPE.label, live && "text-destructive")}>
          {live && <span className="size-1.5 rounded-full bg-destructive" />}
          {live ? t("dashboard.today.happeningNow") : t("dashboard.today.nextUp")}
        </span>
        <span className="mt-0.5 block truncate text-sm font-semibold tracking-tight" dir="auto">{itemTitle(item)}</span>
        <span className={cn("mt-0.5 flex min-w-0 items-center gap-2", TYPE.meta)}>
          <span className="shrink-0 font-medium tabular-nums text-foreground">{when}</span>
          {item.kind === "event" && item.occurrence.location && (
            <span className="flex min-w-0 items-center gap-1">
              <MapPin className="size-3 shrink-0" />
              <span className="truncate" dir="auto">{item.occurrence.location}</span>
            </span>
          )}
          {item.kind === "task" && (
            <span className="flex items-center gap-1">
              <span className={cn("size-1.5 rounded-full", PRIORITY_STYLES[item.task.priority].dot)} />
              {PRIORITY_STYLES[item.task.priority].label}
            </span>
          )}
        </span>
      </span>
    </>
  );

  const className = cn(PANEL, "w-full text-start", PRESSABLE, "hover:bg-muted active:bg-muted");
  if (item.kind === "reminder") {
    return <Link to="/reminders" className={className}>{body}</Link>;
  }
  return (
    <button
      type="button"
      className={className}
      onClick={() => (item.kind === "event" ? onOpenEvent(item.occurrence) : onOpenTask(item.task))}
    >
      {body}
    </button>
  );
}
