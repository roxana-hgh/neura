import { useState } from "react";
import { addMonths, addWeeks, format, max, parseISO } from "date-fns";
import { Bell, Repeat } from "lucide-react";
import ResponsiveModal, { ModalActions, ModalBody } from "@/components/shared/ResponsiveModal";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatWhen } from "@/features/reminders/lib/reminderTime";
import {
  useDeleteGoal, useExtendGoal, useGoalLinkedReminders, useSetGoalStatus,
} from "@/features/goals/hooks/useGoals";
import type { GoalBase, LinkedReminder } from "@/features/goals/types/goal";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n/i18n";

interface BaseProps {
  goal: GoalBase;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function ReminderRow({ r, children }: { r: LinkedReminder; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 py-1.5 text-sm">
      {children}
      <div className="min-w-0 flex-1">
        <p className="truncate">{r.title}</p>
        <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
          {r.repeat !== "none" ? <Repeat className="size-3" /> : <Bell className="size-3" />}
          {r.status === "paused" ? i18n.t("goals.close.paused") : formatWhen(r.nextAt)}
        </p>
      </div>
    </div>
  );
}

/**
 * Complete or cancel. Reminders the goal created are turned off; the user picks which of
 * their own linked reminders stay on. Standalone reminders aren't listed — they're never touched.
 */
export function CloseGoalDialog({ goal, open, onOpenChange, status }: BaseProps & { status: "completed" | "cancelled" }) {
  const { t } = useTranslation();
  const { data: reminders = [], isLoading } = useGoalLinkedReminders(goal.id, open);
  const setStatus = useSetGoalStatus();
  const [keep, setKeep] = useState<string[]>([]);
  const [note, setNote] = useState("");

  // reset when the dialog opens (adjusting state during render, not in an effect)
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setKeep([]);
      setNote("");
    }
  }

  const active = reminders.filter((r) => r.status === "active");
  const auto = active.filter((r) => r.origin === "goal_auto");
  const manual = active.filter((r) => r.origin === "manual");
  const completing = status === "completed";

  const confirm = () =>
    setStatus.mutate({ id: goal.id, status, keepReminderIds: keep, note }, {
      onSuccess: (res) => {
        onOpenChange(false);
        const off = res.reminderChanges.paused;
        const msg = completing ? t("goals.toast.completed") : t("goals.toast.cancelled");
        toast.default(off ? t("goals.toast.remindersOff", { message: msg, count: off }) : msg, {
          action: { label: t("common.undo"), onClick: () => setStatus.mutate({ id: goal.id, status: "active" }) },
        });
      },
    });

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={<span className="text-lg font-semibold leading-snug">{completing ? t("goals.close.completeTitle", { title: goal.title }) : t("goals.close.cancelTitle", { title: goal.title })}</span>}
      description={t("goals.close.description")}
      headerExtra={<p className="text-sm text-muted-foreground">
          {completing
            ? goal.progress < 100 ? t("goals.close.progressAt", { percent: goal.progress }) : t("goals.close.reached")
            : t("goals.close.stays")}
        </p>}
    >
      <ModalBody className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="close-note">{completing ? t("goals.close.howDidItGo") : t("goals.close.why")} <span className="font-normal text-muted-foreground">{t("goals.close.optional")}</span></Label>
            <Input id="close-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder={completing ? t("goals.close.reflection") : t("goals.close.whyPlaceholder")} />
          </div>

          {isLoading ? (
            <div className="h-10 animate-pulse rounded-lg bg-muted" />
          ) : active.length > 0 && (
            <div className="rounded-lg border border-border p-3">
              <p className="text-sm font-medium">{t("goals.close.linkedReminders")}</p>
              {auto.length > 0 && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t("goals.close.autoOff", { count: auto.length })}
                </p>
              )}
              {manual.length > 0 && (
                <>
                  <p className="mt-2 text-xs text-muted-foreground">{t("goals.close.yourReminders")}</p>
                  <div className="mt-1 divide-y divide-border/60">
                    {manual.map((r) => (
                      <ReminderRow key={r.id} r={r}>
                        <Checkbox
                          checked={keep.includes(r.id)}
                          onCheckedChange={(c) => setKeep((k) => (c ? [...k, r.id] : k.filter((x) => x !== r.id)))}
                          aria-label={t("goals.close.keep", { title: r.title })}
                        />
                      </ReminderRow>
                    ))}
                  </div>
                </>
              )}
              <p className="mt-2 text-[11px] text-muted-foreground">{t("goals.close.reopenHint")}</p>
            </div>
          )}
      </ModalBody>
      <ModalActions
        submitLabel={completing ? t("goals.close.markComplete") : t("goals.close.cancelGoal")}
        cancelLabel={t("goals.close.notNow")}
        cancelOnMobile
        onCancel={() => onOpenChange(false)}
        onSubmit={confirm}
        busy={setStatus.isPending}
        tone={completing ? "default" : "outline"}
      />
    </ResponsiveModal>
  );
}

/** Move the end date. Deadline and "until the goal ends" reminders move with it. */
export function ExtendGoalDialog({ goal, open, onOpenChange }: BaseProps) {
  const { t } = useTranslation();
  const extend = useExtendGoal();
  // extending a goal whose deadline passed counts from today, not from the old end
  const base = max([parseISO(goal.endDate), new Date()]);
  const options = [
    { label: t("goals.extend.oneWeek"), date: addWeeks(base, 1) },
    { label: t("goals.extend.twoWeeks"), date: addWeeks(base, 2) },
    { label: t("goals.extend.oneMonth"), date: addMonths(base, 1) },
  ].map((o) => ({ ...o, key: format(o.date, "yyyy-MM-dd") }));

  const [endDate, setEndDate] = useState(options[0].key);
  const [note, setNote] = useState("");

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setEndDate(options[0].key);
      setNote("");
    }
  }

  const valid = /^\d{4}-\d{2}-\d{2}$/.test(endDate) && endDate >= goal.startDate;

  const confirm = () =>
    extend.mutate({ id: goal.id, endDate, note }, {
      onSuccess: () => {
        onOpenChange(false);
        toast.success(t("goals.toast.newEndDate", { date: format(parseISO(endDate), "MMM d") }));
      },
    });

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={<span className="text-lg font-semibold leading-none">{t("goals.extend.title")}</span>}
      description={t("goals.extend.description")}
      headerExtra={<p className="text-sm text-muted-foreground">{t("goals.extend.currently", { date: format(parseISO(goal.endDate), "MMM d, yyyy") })}</p>}
    >
      <ModalBody className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {options.map((o) => (
              <button
                key={o.label}
                type="button"
                onClick={() => setEndDate(o.key)}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition",
                  endDate === o.key ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="extend-date">{t("goals.extend.newEndDate")}</Label>
            <Input id="extend-date" type="date" min={goal.startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="extend-note">{t("goals.extend.note")} <span className="font-normal text-muted-foreground">{t("goals.close.optional")}</span></Label>
            <Input id="extend-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder={t("goals.extend.notePlaceholder")} />
          </div>
          <p className="text-[11px] text-muted-foreground">
            {t("goals.extend.hint")}
          </p>
      </ModalBody>
      <ModalActions
        submitLabel={t("common.save")}
        cancelOnMobile
        onCancel={() => onOpenChange(false)}
        onSubmit={confirm}
        busy={extend.isPending}
        disabled={!valid}
      />
    </ResponsiveModal>
  );
}

/** Delete; the user decides whether their own linked reminders go too or become standalone. */
export function DeleteGoalDialog({ goal, open, onOpenChange, onDeleted }: BaseProps & { onDeleted: () => void }) {
  const { t } = useTranslation();
  const { data: reminders = [] } = useGoalLinkedReminders(goal.id, open);
  const remove = useDeleteGoal();
  const [keepReminders, setKeepReminders] = useState(true);
  const manual = reminders.filter((r) => r.origin === "manual");

  const confirm = () =>
    remove.mutate({ id: goal.id, keepReminders }, {
      onSuccess: () => {
        onOpenChange(false);
        toast.success(t("goals.toast.deleted"));
        onDeleted();
      },
    });

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={<span className="text-lg font-semibold leading-snug">{t("goals.delete.title", { title: goal.title })}</span>}
      description={t("goals.delete.description")}
      headerExtra={
        <p className="text-sm text-muted-foreground">
          {goal.parentId ? t("goals.delete.subBody") : t("goals.delete.body")}
        </p>
      }
    >
      <ModalBody className="space-y-4">
        {manual.length > 0 && (
          <div className="space-y-2 rounded-lg border border-border p-3 text-sm">
            <p className="font-medium">{t("goals.delete.reminders", { count: manual.length })}</p>
            {[
              { value: true, label: t("goals.delete.keep") },
              { value: false, label: t("goals.delete.remove") },
            ].map((o) => (
              <label key={String(o.value)} className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="keep-reminders" checked={keepReminders === o.value} onChange={() => setKeepReminders(o.value)} className="accent-primary" />
                {o.label}
              </label>
            ))}
          </div>
        )}

      </ModalBody>
      <ModalActions
        submitLabel={t("common.delete")}
        cancelOnMobile
        onCancel={() => onOpenChange(false)}
        onSubmit={confirm}
        busy={remove.isPending}
        tone="danger"
      />
    </ResponsiveModal>
  );
}
