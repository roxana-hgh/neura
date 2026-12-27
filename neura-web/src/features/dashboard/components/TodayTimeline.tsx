import { useState } from "react";
import { differenceInMinutes } from "date-fns";
import { CalendarClock, Flag, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import SectionCard from "@/components/shared/SectionCard";
import { cn } from "@/lib/utils";
import { NeuraSignal } from "@/features/assistant/components/NeuraSignal";
import { useAskNeura } from "@/features/assistant/hooks/useAskNeura";
import LoadError from "@/features/dashboard/components/LoadError";
import RowSkeleton from "@/features/dashboard/components/RowSkeleton";
import type { LoadState } from "@/features/dashboard/hooks/useDashboardAgenda";
import type { Timeline, TimelineItem } from "@/features/dashboard/utils/agenda";
import { FOCUS_RING } from "@/features/dashboard/utils/styles";
import { eventColor } from "@/features/events/lib/eventColors";
import { formatClock, formatSpan, isHappening } from "@/features/events/lib/eventTime";
import type { EventOccurrence } from "@/features/events/types/event";
import type { Task } from "@/features/tasks/types/task";

const MAX_AHEAD = 5;

interface Props {
  timeline: Timeline;
  now: Date;
  state: LoadState;
  onOpenTask: (task: Task) => void;
  onOpenEvent: (occurrence: EventOccurrence) => void;
  onAddEvent: () => void;
  className?: string;
}

const ROW = cn("flex w-full cursor-pointer items-start gap-3 rounded-lg px-2 py-2 text-start transition-colors hover:bg-muted/50 active:bg-muted", FOCUS_RING);

function Row({ item, now, isNext, onOpen }: { item: TimelineItem; now: Date; isNext: boolean; onOpen: () => void }) {
  const { t } = useTranslation();
  const event = item.kind === "event" ? item.occurrence : null;
  const live = isHappening(item.start, item.end, now);
  const over = item.kind === "event" ? item.end <= now : item.start <= now;
  const minutes = Math.max(1, differenceInMinutes(item.start, now));
  const highlighted = live || isNext;

  const badge = live ? t("dashboard.timeline.now") : isNext ? (minutes < 60 ? t("dashboard.timeline.inMinutes", { count: minutes }) : t("dashboard.timeline.next")) : null;
  const meta = item.kind === "event"
    ? [formatSpan(item.start, item.end, false), event!.location].filter(Boolean).join(" · ")
    : item.task.completed ? t("dashboard.timeline.deadlineDone") : over ? t("dashboard.timeline.deadlinePassed") : t("dashboard.timeline.deadline");

  return (
    <li>
      <button type="button" onClick={onOpen} aria-current={live ? "time" : undefined} className={cn(ROW, over && "opacity-60 hover:opacity-100", highlighted && "bg-muted/60")}>
        <span className={cn("w-16 shrink-0 text-xs leading-5 tabular-nums", highlighted ? "font-medium text-foreground" : "text-muted-foreground")}>{formatClock(item.start)}</span>
        {event ? (
          <span aria-hidden="true" className={cn("mt-0.5 h-8 w-0.75 shrink-0 rounded-full", eventColor(event.color).solid)} />
        ) : (
          <Flag aria-hidden="true" className="-mx-1.5 mt-1 size-3.5 shrink-0 text-muted-foreground" />
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span dir="auto" className={cn("min-w-0 truncate text-sm leading-5", highlighted ? "font-semibold" : "font-medium", item.kind === "deadline" && item.task.completed && "line-through")}>
              {event ? event.title : (item as Extract<TimelineItem, { kind: "deadline" }>).task.title}
            </span>
            {badge && (
              <span className={cn("ms-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", live ? "bg-foreground text-background" : "bg-background text-foreground")}>{badge}</span>
            )}
          </span>
          <span className="block truncate text-xs text-muted-foreground">{meta}</span>
        </span>
      </button>
    </li>
  );
}

/** Today by the clock: events, and the deadlines of tasks that have a time (links to the same task). */
export default function TodayTimeline({ timeline, now, state, onOpenTask, onOpenEvent, onAddEvent, className }: Props) {
  const { t } = useTranslation();
  const ask = useAskNeura();
  const [showPast, setShowPast] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const { allDay, items } = timeline;

  const isPast = (i: TimelineItem) => (i.kind === "event" ? i.end <= now : i.start <= now);
  const past = items.filter(isPast);
  const ahead = items.filter((i) => !isPast(i));
  const visible = [...(showPast ? past : []), ...(showAll ? ahead : ahead.slice(0, MAX_AHEAD))];
  const nextKey = ahead.find((i) => i.start > now)?.key;
  const more = ahead.length - MAX_AHEAD;
  const toggle = cn("rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground", FOCUS_RING);

  return (
    <SectionCard
      icon={<CalendarClock className="size-4 text-muted-foreground" />}
      title={t("dashboard.timeline.title")}
      viewAllTo="/calendar"
      action={
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={t("dashboard.timeline.askNeura")} title={t("dashboard.timeline.askNeura")} className="-my-0.5 max-sm:-my-1.5 max-sm:size-9">
                <NeuraSignal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => ask(t("assistant.quick.find_time.message"), "find_time")}>{t("assistant.quick.find_time.label")}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => ask(t("dashboard.ask.reorganize"))}>{t("dashboard.timeline.reorganize")}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => ask(t("dashboard.ask.explain"))}>{t("dashboard.timeline.explain")}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="ghost" size="icon-sm" onClick={onAddEvent} aria-label={t("dashboard.timeline.addEvent")} title={t("dashboard.timeline.addEvent")} className="-my-0.5 text-muted-foreground max-sm:-my-1.5 max-sm:size-9">
            <Plus />
          </Button>
        </>
      }
      className={className}
      contentClassName="px-2 pt-1.5 pb-2.5"
    >
      {state.loading ? (
        <div className="px-2 pt-1.5"><RowSkeleton rows={3} className="h-11" /></div>
      ) : state.failed ? (
        <div className="px-2"><LoadError onRetry={state.retry} /></div>
      ) : (
        <>
          {allDay.length > 0 && (
            <ul aria-label={t("dashboard.timeline.allDay")}>
              {allDay.map((o) => (
                <li key={`${o.id}-${o.occurrenceStart}`}>
                  <button type="button" onClick={() => onOpenEvent(o)} className={cn(ROW, "items-center py-1.5")}>
                    <span className="w-16 shrink-0 text-xs text-muted-foreground">{t("dashboard.timeline.allDay")}</span>
                    <span aria-hidden="true" className={cn("h-4 w-0.75 shrink-0 rounded-full", eventColor(o.color).solid)} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium"><bdi>{o.title}</bdi></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {past.length > 0 && (
            <button type="button" aria-expanded={showPast} onClick={() => setShowPast(!showPast)} className={toggle}>
              {showPast ? t("dashboard.timeline.hideEarlier") : t("dashboard.timeline.earlier", { count: past.length })}
            </button>
          )}
          {visible.length > 0 && (
            <ol className="space-y-0.5">
              {visible.map((item) => (
                <Row key={item.key} item={item} now={now} isNext={item.key === nextKey} onOpen={() => (item.kind === "event" ? onOpenEvent(item.occurrence) : onOpenTask(item.task))} />
              ))}
            </ol>
          )}
          {!ahead.length && !allDay.length && (
            <p className="px-2 py-2 text-sm text-pretty text-muted-foreground">
              {items.length ? t("dashboard.timeline.over") : t("dashboard.timeline.empty")}
            </p>
          )}
          {more > 0 && (
            <button type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className={toggle}>
              {showAll ? t("dashboard.chips.showLess") : t("dashboard.chips.more", { count: more })}
            </button>
          )}
        </>
      )}
    </SectionCard>
  );
}
