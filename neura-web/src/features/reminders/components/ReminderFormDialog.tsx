import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { endOfDay, format, parseISO } from "date-fns";
import { Repeat, Trash2 } from "lucide-react";
import ResponsiveModal, { ModalActions, ModalBody } from "@/components/shared/ResponsiveModal";
import MoreOptions from "@/components/shared/MoreOptions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AlertDialog from "@/components/shared/AlertDialog";
import DatePicker from "@/components/shared/DatePicker";
import TimePicker from "@/components/shared/TimePicker";
import { ReminderLinkPicker } from "@/features/reminders/components/ReminderLinkPicker";
import { useCreateReminder, useDeleteReminder, useUpdateReminder } from "@/features/reminders/hooks/useReminders";
import {
  combineDateTime, describeRepeat, quickTimePresets, REPEAT_LABELS, userTimeZone, weekdayLetter,
} from "@/features/reminders/lib/reminderTime";
import { reminderFormSchema, type ReminderFormValues } from "@/features/reminders/schemas/reminder.schema";
import type { Reminder, ReminderInput, ReminderLink, ReminderRepeat } from "@/features/reminders/types/reminder";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export interface ReminderDefaults {
  title?: string;
  description?: string;
  at?: Date;
  link?: ReminderLink | null;
}

interface ReminderFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this reminder; omit to create one */
  reminder?: Reminder | null;
  defaults?: ReminderDefaults;
  /** Keep the link fixed (e.g. created from a goal or task) */
  lockLink?: boolean;
  /** Called with the saved reminder (e.g. to record what a brainstorm became) */
  onSaved?: (reminder: Reminder) => void;
}

const UNIT = { daily: "tasks.repeat.unitDay", weekly: "tasks.repeat.unitWeek", monthly: "tasks.repeat.unitMonth", yearly: "tasks.repeat.unitYear" } as const;

function linkOf(r: Reminder): ReminderLink | null {
  if (r.goal) return { type: "goal", id: r.goal.id, title: r.goal.title };
  if (r.task) return { type: "task", id: r.task.id, title: r.task.title };
  if (r.note) return { type: "note", id: r.note.id, title: r.note.title };
  return null;
}

function defaultValues(reminder: Reminder | null | undefined, defaults: ReminderDefaults | undefined): ReminderFormValues {
  if (reminder) {
    const at = new Date(reminder.scheduledAt);
    return {
      title: reminder.title,
      description: reminder.description ?? "",
      date: format(at, "yyyy-MM-dd"),
      time: format(at, "HH:mm"),
      repeat: reminder.repeat,
      interval: reminder.interval,
      weekdays: reminder.weekdays,
      hasEnd: !!reminder.repeatUntil,
      endDate: reminder.repeatUntil ? format(new Date(reminder.repeatUntil), "yyyy-MM-dd") : "",
    };
  }
  const at = defaults?.at ?? quickTimePresets().find((p) => p.id === "tomorrow")!.at();
  return {
    title: defaults?.title ?? "",
    description: defaults?.description ?? "",
    date: format(at, "yyyy-MM-dd"),
    time: format(at, "HH:mm"),
    repeat: "none",
    interval: 1,
    weekdays: [],
    hasEnd: false,
    endDate: "",
  };
}

export function ReminderFormDialog({ open, onOpenChange, reminder, defaults, lockLink, onSaved }: ReminderFormDialogProps) {
  const { t } = useTranslation();
  const isEdit = !!reminder;
  const createReminder = useCreateReminder();
  const updateReminder = useUpdateReminder();
  const deleteReminder = useDeleteReminder();
  const isPending = createReminder.isPending || updateReminder.isPending;

  const [link, setLink] = useState<ReminderLink | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { register, control, handleSubmit, reset, setValue, formState: { errors } } = useForm<ReminderFormValues>({
    resolver: zodResolver(reminderFormSchema),
    defaultValues: defaultValues(reminder, defaults),
  });

  // refill whenever the dialog opens
  useEffect(() => {
    if (!open) return;
    reset(defaultValues(reminder, defaults));
    setLink(reminder ? linkOf(reminder) : defaults?.link ?? null);
    // the folded part opens by itself when it already holds something
    setMoreOpen(
      reminder
        ? !!reminder.description || reminder.repeat !== "none" || !!linkOf(reminder)
        : !!defaults?.description || !!defaults?.link,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reminder]);

  const [date, time, repeat, interval, weekdays, hasEnd, endDate] = useWatch({
    control, name: ["date", "time", "repeat", "interval", "weekdays", "hasEnd", "endDate"],
  });
  const description = useWatch({ control, name: "description" });

  // an error inside the folded part must be visible, or Save looks broken
  useEffect(() => {
    if (errors.interval || errors.endDate) setMoreOpen(true);
  }, [errors.interval, errors.endDate]);

  const setRepeat = (value: ReminderRepeat) => {
    setValue("repeat", value);
    // weekly starts on the chosen date's weekday
    if (value === "weekly" && weekdays.length === 0 && date) setValue("weekdays", [parseISO(date).getDay()]);
  };

  const toggleWeekday = (day: number) => {
    const next = weekdays.includes(day) ? weekdays.filter((d) => d !== day) : [...weekdays, day];
    setValue("weekdays", next.length ? next : weekdays); // keep at least one
  };

  const applyPreset = (at: Date) => {
    setValue("date", format(at, "yyyy-MM-dd"), { shouldValidate: true });
    setValue("time", format(at, "HH:mm"), { shouldValidate: true });
  };

  const onSubmit = (values: ReminderFormValues) => {
    const at = combineDateTime(values.date, values.time);
    const repeats = values.repeat !== "none";
    const schedule: ReminderInput = {
      scheduled_at: at.toISOString(),
      time_zone: userTimeZone(),
      repeat: values.repeat,
      interval: repeats ? values.interval : 1,
      weekdays: values.repeat === "weekly" ? values.weekdays : [],
      repeat_until: repeats && values.hasEnd ? endOfDay(parseISO(values.endDate)).toISOString() : null,
    };
    const linkFields: ReminderInput = {
      goal_id: link?.type === "goal" ? link.id : null,
      task_id: link?.type === "task" ? link.id : null,
      note_id: link?.type === "note" ? link.id : null,
    };
    const base: ReminderInput = { title: values.title.trim(), description: values.description.trim() || null };

    if (isEdit) {
      const before = defaultValues(reminder, undefined);
      const scheduleChanged = (["date", "time", "repeat", "interval", "weekdays", "hasEnd", "endDate"] as const)
        .some((k) => JSON.stringify(before[k]) !== JSON.stringify(values[k]));
      const prevLink = linkOf(reminder);
      const linkChanged = prevLink?.id !== link?.id || prevLink?.type !== link?.type;
      // unchanged schedule isn't sent, so editing a title doesn't restart a series
      updateReminder.mutate(
        { id: reminder.id, ...base, ...(scheduleChanged && schedule), ...(linkChanged && linkFields) },
        { onSuccess: (saved) => { toast.success(t("reminders.toast.updated")); onSaved?.(saved); onOpenChange(false); } },
      );
    } else {
      createReminder.mutate(
        { ...base, ...schedule, ...linkFields },
        { onSuccess: (saved) => { toast.success(t("reminders.toast.created")); onSaved?.(saved); onOpenChange(false); } },
      );
    }
  };

  const summary = describeRepeat({ repeat, interval: interval || 1, weekdays });
  const extras = [repeat !== "none" && t("reminders.form.repeat"), !!link && t("reminders.form.link"), !!description && t("reminders.form.details")].filter(Boolean) as string[];

  return (
    <>
      <ResponsiveModal
        open={open}
        onOpenChange={onOpenChange}
        preventOutsideClose
        title={<span className="text-lg font-semibold leading-none">{isEdit ? t("reminders.form.editTitle") : t("reminders.form.newTitle")}</span>}
        description={t("reminders.form.description")}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col">
          <ModalBody className="space-y-4">
            <div>
              <Input
                placeholder={t("reminders.form.titlePlaceholder")}
                autoFocus={!isEdit}
                aria-label={t("reminders.form.title")}
                className="h-11 text-base md:text-base"
                {...register("title")}
              />
              {errors.title && <p className="mt-1 text-xs text-destructive">{errors.title.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>{t("reminders.form.when")}</Label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <DatePicker
                  aria-label={t("reminders.form.date")}
                  value={date}
                  min={format(new Date(), "yyyy-MM-dd")}
                  onChange={(day) => setValue("date", day, { shouldValidate: true })}
                />
                <TimePicker
                  aria-label={t("reminders.form.time")}
                  value={time}
                  onChange={(t) => t && setValue("time", t, { shouldValidate: true })}
                  required
                  hint={t("reminders.form.remindAt")}
                  formatTime={(t) => t}
                />
              </div>
              {(errors.date || errors.time) && (
                <p className="text-xs text-destructive">{errors.date?.message ?? errors.time?.message}</p>
              )}
              <div className="flex flex-wrap gap-1.5">
                {quickTimePresets().map((p) => {
                  const at = p.at();
                  const active = date === format(at, "yyyy-MM-dd") && time === format(at, "HH:mm");
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPreset(at)}
                      className={cn(
                        "cursor-pointer rounded-full border px-2.5 py-0.5 text-xs transition",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
                      )}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <MoreOptions open={moreOpen} onOpenChange={setMoreOpen} summary={extras}>
              <div className="space-y-2">
                <Label htmlFor="reminder-details">{t("reminders.form.details")}</Label>
                <Textarea id="reminder-details" placeholder={t("reminders.form.optional")} rows={2} className="max-h-40" {...register("description")} />
              </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5"><Repeat className="size-3.5" /> {t("reminders.form.repeat")}</Label>
              <Controller
                control={control}
                name="repeat"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => setRepeat(v as ReminderRepeat)}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(Object.keys(REPEAT_LABELS) as ReminderRepeat[]).map((r) => (
                        <SelectItem key={r} value={r}>{REPEAT_LABELS[r]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />

              {repeat !== "none" && (
                <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">{t("reminders.form.every")}</span>
                    <Input type="number" min={1} max={365} className="h-8 w-16" {...register("interval", { valueAsNumber: true })} />
                    <span className="text-muted-foreground">{t(UNIT[repeat], { count: interval > 1 ? interval : 1 })}</span>
                  </div>
                  {errors.interval && <p className="text-xs text-destructive">{errors.interval.message}</p>}

                  {repeat === "weekly" && (
                    <div className="flex gap-1">
                      {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleWeekday(day)}
                          aria-pressed={weekdays.includes(day)}
                          className={cn(
                            "h-7 flex-1 cursor-pointer rounded-md border text-[11px] font-medium transition",
                            weekdays.includes(day)
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {weekdayLetter(day)}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-muted-foreground">{t("reminders.form.ends")}</span>
                    <button
                      type="button"
                      onClick={() => setValue("hasEnd", false)}
                      className={cn("cursor-pointer rounded-full border px-2.5 py-0.5 text-xs", !hasEnd ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground")}
                    >
                      {t("reminders.form.never")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setValue("hasEnd", true)}
                      className={cn("cursor-pointer rounded-full border px-2.5 py-0.5 text-xs", hasEnd ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground")}
                    >
                      {t("reminders.form.onDate")}
                    </button>
                    {hasEnd && (
                      <DatePicker
                        aria-label={t("reminders.form.endDate")}
                        value={endDate}
                        min={date}
                        onChange={(day) => setValue("endDate", day, { shouldValidate: true })}
                        className="h-8 w-40"
                      />
                    )}
                  </div>
                  {errors.endDate && <p className="text-xs text-destructive">{errors.endDate.message}</p>}
                  {summary && <p className="text-[11px] text-muted-foreground">{t("reminders.form.summaryAt", { rule: summary, time })}</p>}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>{t("reminders.form.link")} <span className="font-normal text-muted-foreground">{t("reminders.form.linkOptional")}</span></Label>
              <ReminderLinkPicker value={link} onChange={setLink} locked={lockLink} />
            </div>

            </MoreOptions>
          </ModalBody>

          <ModalActions
            submitLabel={isEdit ? t("common.save") : t("common.create")}
            busy={isPending}
            onCancel={() => onOpenChange(false)}
            leading={
              isEdit ? (
                <Button type="button" variant="destructive-soft" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="size-3.5" /> {t("common.delete")}
                </Button>
              ) : undefined
            }
          />
        </form>
      </ResponsiveModal>

      <AlertDialog
        open={confirmDelete}
        setOpen={setConfirmDelete}
        title={t("reminders.form.deleteTitle")}
        description={t(reminder?.repeat !== "none" ? "reminders.form.deleteSeriesBody" : "reminders.form.deleteBody", { title: reminder?.title ?? "" })}
        acceptButtonText={t("common.delete")}
        AcceptButtonVariant="danger"
        onConfirm={() => reminder && deleteReminder.mutate(reminder.id, {
          onSuccess: () => { toast.success(t("reminders.toast.deleted")); onOpenChange(false); },
        })}
      />
    </>
  );
}
