import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlarmClockOff, BellRing, Check, Clock, MoreHorizontal, Pause, Pencil, Play, Repeat, SkipForward, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LINK_ICONS } from "@/features/reminders/lib/linkIcons";
import {
  useCompleteReminder, useDeleteReminder, useReopenReminder, useSetReminderPaused, useSnoozeReminder,
} from "@/features/reminders/hooks/useReminders";
import { describeRepeat, formatWhen, isOverdue, snoozePresets } from "@/features/reminders/lib/reminderTime";
import type { Reminder } from "@/features/reminders/types/reminder";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useSlowFlag } from "@/hooks/useSlowFlag";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n/i18n";

interface ReminderItemProps {
  reminder: Reminder;
  onEdit: (reminder: Reminder) => void;
  /** Row from the "Done" tab */
  done?: boolean;
  /** Hide the link chip (e.g. when listed inside the linked goal) */
  hideLink?: boolean;
}

function LinkChip({ reminder }: { reminder: Reminder }) {
  const link = reminder.goal
    ? { type: "goal" as const, title: reminder.goal.title, to: `/goal/${reminder.goal.parentId ?? reminder.goal.id}` }
    : reminder.task
      ? { type: "task" as const, title: reminder.task.title, to: "/tasks" }
      : reminder.note
        ? { type: "note" as const, title: reminder.note.title || i18n.t("reminders.item.untitled"), to: `/note/${reminder.note.id}` }
        : null;
  if (!link) return null;
  const Icon = LINK_ICONS[link.type];
  return (
    <Link
      to={link.to}
      onClick={(e) => e.stopPropagation()}
      className="inline-flex max-w-44 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
    >
      <Icon className="size-3 shrink-0" />
      <span className="truncate">{link.title}</span>
    </Link>
  );
}

export function ReminderItem({ reminder: r, onEdit, done = false, hideLink = false }: ReminderItemProps) {
  const { t } = useTranslation();
  const complete = useCompleteReminder();
  const reopen = useReopenReminder();
  const snooze = useSnoozeReminder();
  const setPaused = useSetReminderPaused();
  const remove = useDeleteReminder();

  const repeats = r.repeat !== "none";
  const paused = r.status === "paused";
  const overdue = !done && isOverdue(r);
  const snoozed = !done && !!r.snoozedUntil && new Date(r.snoozedUntil) > new Date();
  const repeatText = describeRepeat(r);

  // ticked by hand: fill the circle and draw the strike while it saves (the row leaves after a moment)
  const [completing, setCompleting] = useState(false);
  const slow = useSlowFlag(complete.isPending);

  const markDone = () => {
    setCompleting(true);
    complete.mutate({ id: r.id }, {
      onError: () => setCompleting(false),
      onSuccess: (updated) => {
        if (updated.status === "completed") {
          toast.default(t("reminders.toast.done"), { action: { label: t("common.undo"), onClick: () => reopen.mutate(r.id) } });
        } else {
          toast.default(t("reminders.toast.doneNext", { when: formatWhen(updated.nextAt) }));
        }
      },
    });
  };

  return (
    <div
      className={cn(
        "group flex items-start gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/40 sm:px-3",
        paused && "opacity-60",
      )}
    >
      {done ? (
        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-3" strokeWidth={3} />
        </span>
      ) : paused ? (
        <button
          type="button"
          onClick={() => setPaused.mutate({ id: r.id, paused: false })}
          className="mt-0.5 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border text-muted-foreground hover:border-primary hover:text-primary"
          aria-label={t("reminders.item.resumeLabel", { title: r.title })}
          title={t("reminders.item.resume")}
        >
          <Play className="size-2.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={markDone}
          disabled={completing}
          aria-busy={slow || undefined}
          className={cn(
            "group/check relative mt-0.5 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition",
            completing
              ? "done-pop border-primary bg-primary text-primary-foreground"
              : overdue ? "border-rose-500" : "border-muted-foreground/40 hover:border-primary",
          )}
          aria-label={t("reminders.item.markDone", { title: r.title })}
          title={repeats ? t("reminders.item.doneThisTime") : t("reminders.item.done")}
        >
          <Check
            className={cn("size-3 transition", completing ? "opacity-100" : "text-primary opacity-0 group-hover/check:opacity-100")}
            strokeWidth={3}
          />
          {slow && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-[5px] animate-spin rounded-full border-2 border-primary/20 border-t-primary motion-reduce:animate-none"
            />
          )}
        </button>
      )}

      <button type="button" onClick={() => onEdit(r)} className="min-w-0 flex-1 cursor-pointer text-start">
        <p className={cn("truncate text-sm font-medium transition-colors duration-300", (done || completing) && "text-muted-foreground", done && "line-through")}>
          <span className={cn(completing && "strike-draw")}>{r.title}</span>
        </p>
        {r.description && !done && <p className="truncate text-xs text-muted-foreground">{r.description}</p>}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          <span className={cn("inline-flex items-center gap-1 tabular-nums", overdue && "font-medium text-rose-600 dark:text-rose-400")}>
            {snoozed ? <BellRing className="size-3" /> : <Clock className="size-3" />}
            {done
              ? t("reminders.item.doneAt", { when: formatWhen(r.doneAt!) })
              : snoozed
                ? t("reminders.item.snoozedTo", { when: formatWhen(r.snoozedUntil!) })
                : formatWhen(r.nextAt)}
          </span>
          {repeatText && (
            <span className="inline-flex items-center gap-1"><Repeat className="size-3" />{repeatText}</span>
          )}
          {paused && (
            <span className="inline-flex items-center gap-1">
              <AlarmClockOff className="size-3" />{r.suspendedBy === "goal" ? t("reminders.item.pausedWithGoal") : t("reminders.item.paused")}
            </span>
          )}
          {!hideLink && <LinkChip reminder={r} />}
        </div>
      </button>

      {!done && (
        <div className="flex shrink-0 items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
          {!paused && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={t("reminders.item.snooze")} title={t("reminders.item.snooze")} className="text-muted-foreground">
                  <BellRing className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel className="text-xs text-muted-foreground">{t("reminders.item.snoozeUntil")}</DropdownMenuLabel>
                {snoozePresets().map((p) => (
                  <DropdownMenuItem
                    key={p.id}
                    onSelect={() => snooze.mutate({ id: r.id, until: p.at() }, {
                      onSuccess: (u) => toast.default(t("reminders.toast.snoozedTo", { when: formatWhen(u.nextAt) })),
                    })}
                  >
                    {p.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => onEdit(r)}>{t("reminders.item.pickNewTime")}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={t("reminders.item.moreActions")} className="text-muted-foreground">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              <DropdownMenuItem onSelect={() => onEdit(r)}><Pencil /> {t("common.edit")}</DropdownMenuItem>
              {repeats && !paused && (
                <>
                  <DropdownMenuItem onSelect={() => complete.mutate({ id: r.id, skip: true })}>
                    <SkipForward /> {t("reminders.item.skip")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => complete.mutate({ id: r.id, scope: "series" }, {
                    onSuccess: () => toast.default(t("reminders.toast.seriesEnded"), { action: { label: t("common.undo"), onClick: () => reopen.mutate(r.id) } }),
                  })}>
                    <Check /> {t("reminders.item.endSeries")}
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuItem onSelect={() => setPaused.mutate({ id: r.id, paused: !paused })}>
                {paused ? <><Play /> {t("reminders.item.resume")}</> : <><Pause /> {t("reminders.item.pause")}</>}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => remove.mutate(r.id, { onSuccess: () => toast.success(t("reminders.toast.deleted")) })}
              >
                <Trash2 /> {t("common.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </div>
  );
}
