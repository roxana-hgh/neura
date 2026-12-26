import { Fragment, useState, type ReactNode } from "react";
import { Bell, CalendarClock, Check, MapPin, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import EmptyState from "@/components/shared/EmptyState";
import SectionCard from "@/components/shared/SectionCard";
import { cn } from "@/lib/utils";
import { FOCUS_RING } from "@/features/dashboard/utils/styles";
import { formatClock, formatSpan, isHappening } from "@/features/events/lib/eventTime";
import { eventColor } from "@/features/events/lib/eventColors";
import type { EventOccurrence } from "@/features/events/types/event";
import type { Task } from "@/features/tasks/types/task";
import { useTaskCheck } from "@/features/tasks/hooks/useTaskCheck";
import { PRIORITY_STYLES } from "@/features/tasks/utils/calendar";
import { isPastDue } from "@/features/tasks/utils/dueDate";
import { useCompleteReminder } from "@/features/reminders/hooks/useReminders";
import { describeRepeat } from "@/features/reminders/lib/reminderTime";
import type { Timeline, TimelineItem } from "@/features/dashboard/utils/agenda";

interface Props {
  timeline: Timeline;
  now: Date;
  isLoading: boolean;
  onOpenTask: (task: Task) => void;
  onOpenEvent: (occurrence: EventOccurrence) => void;
  onAddEvent: () => void;
  className?: string;
}

/** One row: time on the start side, a dot on the rail, the item. */
function Row({ time, dot, faded, children }: { time: ReactNode; dot: string; faded?: boolean; children: ReactNode }) {
  return (
    <li className={cn("group/row relative flex gap-3", faded && "opacity-55 transition-opacity hover:opacity-100")}>
      <div className="w-14 shrink-0 pt-2 text-end text-[11px] leading-4 tabular-nums text-muted-foreground">{time}</div>
      <div className="relative flex w-3 shrink-0 justify-center">
        <span className="absolute inset-y-0 w-px bg-border group-first/row:top-3 group-last/row:bottom-auto group-last/row:h-3" />
        <span className={cn("relative mt-3 size-2 rounded-full ring-4 ring-card", dot)} />
      </div>
      <div className="min-w-0 flex-1 pb-1.5">{children}</div>
    </li>
  );
}

function NowLine({ now }: { now: Date }) {
  const { t } = useTranslation();
  return (
    <li className="relative flex items-center gap-3 py-0.5" aria-label={t("dashboard.timeline.now")}>
      <div className="w-14 shrink-0 text-end text-[11px] font-semibold tabular-nums text-destructive">{formatClock(now)}</div>
      <div className="relative flex w-3 shrink-0 justify-center">
        <span className="absolute inset-y-[-0.375rem] w-px bg-border" />
        <span className="relative size-2 rounded-full bg-destructive ring-4 ring-destructive/20" />
      </div>
      <div className="h-px flex-1 bg-linear-to-r from-destructive/70 to-transparent rtl:bg-linear-to-l" />
    </li>
  );
}

function EventRow({ item, now, onOpen }: { item: Extract<TimelineItem, { kind: "event" }>; now: Date; onOpen: () => void }) {
  const { t } = useTranslation();
  const o = item.occurrence;
  const color = eventColor(o.color);
  const live = isHappening(item.start, item.end, now);

  return (
    <Row time={formatClock(item.start)} dot={color.solid} faded={item.end <= now}>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "w-full rounded-lg px-3 py-1.5 text-start transition-[filter] hover:brightness-95 active:brightness-90 dark:hover:brightness-125",
          FOCUS_RING,
          color.chip,
          live && "ring-1 ring-current/25",
        )}
      >
        <div className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-[13px] font-medium" dir="auto">{o.title}</span>
          {live && (
            <span className="shrink-0 rounded-full bg-background/70 px-1.5 py-px text-[10px] font-semibold">{t("dashboard.timeline.now")}</span>
          )}
        </div>
        <p className="flex min-w-0 items-center gap-2.5 text-[11px] opacity-80">
          <span className="shrink-0 tabular-nums">{formatSpan(item.start, item.end, false)}</span>
          {o.location && (
            <span className="flex min-w-0 items-center gap-1">
              <MapPin className="size-3 shrink-0" />
              <span className="truncate" dir="auto">{o.location}</span>
            </span>
          )}
        </p>
      </button>
    </Row>
  );
}

function TaskRow({ item, now, onOpen }: { item: Extract<TimelineItem, { kind: "task" }>; now: Date; onOpen: () => void }) {
  const { t } = useTranslation();
  const { task } = item;
  const { done, pending, completing, toggle } = useTaskCheck(task);
  const missed = isPastDue(task, now);

  return (
    <Row time={formatClock(item.start)} dot={done ? "bg-emerald-500" : PRIORITY_STYLES[task.priority].dot} faded={done}>
      <div className="flex items-start gap-2.5 rounded-lg px-3 py-1.5 transition-colors hover:bg-muted/50">
        <Checkbox
          checked={done}
          loading={pending}
          onCheckedChange={(c) => toggle(c === true)}
          aria-label={task.title}
          className="mt-0.5 rounded-full max-sm:size-4 max-sm:after:absolute max-sm:after:-inset-2.5"
        />
        <button type="button" onClick={onOpen} className={cn("min-w-0 flex-1 rounded-md text-start", FOCUS_RING)}>
          <span className={cn("block truncate text-[13px] transition-colors duration-300", done && "text-muted-foreground", done && !completing && "line-through")} dir="auto">
            <span className={cn(completing && "strike-draw")}>{task.title}</span>
          </span>
          <span className="flex flex-wrap gap-x-2 text-[11px] text-muted-foreground">
            <span className={cn(missed && "font-medium text-destructive")}>
              {missed ? t("dashboard.timeline.missed") : t("dashboard.timeline.task")}
            </span>
            {!done && <span>{PRIORITY_STYLES[task.priority].label}</span>}
          </span>
        </button>
      </div>
    </Row>
  );
}

function ReminderRow({ item, now }: { item: Extract<TimelineItem, { kind: "reminder" }>; now: Date }) {
  const { t } = useTranslation();
  const complete = useCompleteReminder();
  const r = item.reminder;
  const repeat = describeRepeat(r);
  const past = item.start <= now;

  return (
    <Row time={formatClock(item.start)} dot="bg-amber-500">
      <div className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 transition-colors hover:bg-muted/50">
        <Bell className={cn("size-3.5 shrink-0", past ? "text-destructive" : "text-amber-500")} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px]" dir="auto">{r.title}</p>
          <p className="flex flex-wrap gap-x-2 text-[11px] text-muted-foreground">
            <span>{t("dashboard.timeline.reminder")}</span>
            {repeat && <span>{repeat}</span>}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={complete.isPending}
          onClick={() => complete.mutate({ id: r.id })}
          aria-label={t("dashboard.timeline.markDone")}
          title={t("dashboard.timeline.markDone")}
          className="text-muted-foreground hover:text-emerald-600"
        >
          <Check />
        </Button>
      </div>
    </Row>
  );
}

/** Today by the clock: all-day events on top, then events, timed tasks and reminders, with a "now" line. */
export default function TodayTimeline({ timeline, now, isLoading, onOpenTask, onOpenEvent, onAddEvent, className }: Props) {
  const { t } = useTranslation();
  const [showPast, setShowPast] = useState(false);
  const { allDay, items } = timeline;

  // the now line goes before the first item that hasn't started yet
  const nowIndex = items.findIndex((item) => item.start > now);
  const lineAt = nowIndex === -1 ? items.length : nowIndex;
  // long days: fold what's over, but keep the last finished item for context
  const hidden = !showPast && lineAt > 3 ? lineAt - 1 : 0;

  return (
    <SectionCard
      icon={<CalendarClock className="size-4 text-muted-foreground" />}
      title={t("dashboard.timeline.title")}
      viewAllTo="/calendar"
      action={
        <Button variant="ghost" size="icon-xs" onClick={onAddEvent} aria-label={t("dashboard.timeline.addEvent")} title={t("dashboard.timeline.addEvent")} className="text-muted-foreground">
          <Plus />
        </Button>
      }
      className={cn("h-full", className)}
      contentClassName="flex flex-col"
    >
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3">
              <div className="h-4 w-14 animate-pulse motion-reduce:animate-none rounded bg-muted/60" />
              <div className="h-12 flex-1 animate-pulse motion-reduce:animate-none rounded-lg bg-muted/60" />
            </div>
          ))}
        </div>
      ) : !items.length && !allDay.length ? (
        <EmptyState
          compact
          className="flex-1"
          icon={CalendarClock}
          title={t("dashboard.timeline.empty")}
          description={t("dashboard.timeline.emptyHint")}
          action={
            <Button size="sm" variant="outline" onClick={onAddEvent}>
              <Plus /> {t("dashboard.timeline.addEvent")}
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {allDay.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-14 shrink-0 text-end text-xs text-muted-foreground">{t("dashboard.timeline.allDay")}</span>
              <span className="w-3 shrink-0" />
              {allDay.map((o) => (
                <button
                  key={`${o.id}-${o.occurrenceStart}`}
                  type="button"
                  onClick={() => onOpenEvent(o)}
                  className={cn("max-w-full truncate rounded-full px-2.5 py-1 text-xs font-medium transition-[filter] hover:brightness-95 active:brightness-90", FOCUS_RING, eventColor(o.color).chip)}
                  dir="auto"
                >
                  {o.title}
                </button>
              ))}
            </div>
          )}

          {hidden > 0 && (
            <button
              type="button"
              onClick={() => setShowPast(true)}
              className={cn("ms-[4.25rem] rounded-full px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:bg-muted", FOCUS_RING)}
            >
              {t("dashboard.timeline.earlier", { count: hidden })}
            </button>
          )}

          {items.length > 0 && (
            <ol>
              {items.map((item, i) => (
                <Fragment key={item.key}>
                  {i === lineAt && <NowLine now={now} />}
                  {i >= hidden &&
                    (item.kind === "event" ? (
                      <EventRow item={item} now={now} onOpen={() => onOpenEvent(item.occurrence)} />
                    ) : item.kind === "task" ? (
                      <TaskRow item={item} now={now} onOpen={() => onOpenTask(item.task)} />
                    ) : (
                      <ReminderRow item={item} now={now} />
                    ))}
                </Fragment>
              ))}
              {lineAt === items.length && <NowLine now={now} />}
            </ol>
          )}
        </div>
      )}
    </SectionCard>
  );
}
