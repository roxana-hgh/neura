import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { addDays, addHours, addMinutes, differenceInCalendarDays, differenceInMinutes, endOfDay, format, isToday, parseISO, set, startOfHour } from "date-fns";
import { Bell, MapPin, Repeat, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import ResponsiveModal, { ModalActions, ModalBody } from "@/components/shared/ResponsiveModal";
import MoreOptions from "@/components/shared/MoreOptions";
import AlertDialog from "@/components/shared/AlertDialog";
import DatePicker from "@/components/shared/DatePicker";
import TimePicker from "@/components/shared/TimePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateEvent, useDeleteEvent, useUpdateEvent } from "@/features/events/hooks/useEvents";
import { EVENT_COLORS, EVENT_COLOR_OPTIONS } from "@/features/events/lib/eventColors";
import { lastDayOf, REMIND_OPTIONS } from "@/features/events/lib/eventTime";
import { eventFormSchema, type EventFormValues } from "@/features/events/schemas/event.schema";
import type { CalendarEvent, EventInput, EventRepeat } from "@/features/events/types/event";
import {
  combineDateTime, describeRepeat, REPEAT_LABELS, userTimeZone, weekdayLetter,
} from "@/features/reminders/lib/reminderTime";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export interface EventDefaults {
  /** Day to start on (from the calendar); the time is the next full hour today, else 9:00 */
  day?: Date;
  /** Exact start (a slot clicked in the calendar's time grid); wins over `day` */
  start?: Date;
  title?: string;
}

interface EventFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this event (the whole series); omit to create one */
  event?: CalendarEvent | null;
  defaults?: EventDefaults;
}

const UNIT = { daily: "tasks.repeat.unitDay", weekly: "tasks.repeat.unitWeek", monthly: "tasks.repeat.unitMonth", yearly: "tasks.repeat.unitYear" } as const;

const SCHEDULE_FIELDS = [
  "allDay", "startDate", "startTime", "endDate", "endTime", "remind", "repeat", "interval", "weekdays", "hasRepeatEnd", "repeatEndDate",
] as const satisfies (keyof EventFormValues)[];

const dayKeyOf = (d: Date) => format(d, "yyyy-MM-dd");
const timeOf = (d: Date) => format(d, "HH:mm");

function defaultValues(event: CalendarEvent | null | undefined, defaults: EventDefaults | undefined): EventFormValues {
  if (event) {
    const start = new Date(event.startAt);
    const end = new Date(event.endAt);
    return {
      title: event.title,
      description: event.description ?? "",
      location: event.location ?? "",
      color: event.color,
      allDay: event.allDay,
      startDate: dayKeyOf(start),
      startTime: event.allDay ? "09:00" : timeOf(start),
      endDate: dayKeyOf(event.allDay ? lastDayOf(end) : end),
      endTime: event.allDay ? "10:00" : timeOf(end),
      remind: event.remindMinutes === null ? "none" : String(event.remindMinutes),
      repeat: event.repeat,
      interval: event.interval,
      weekdays: event.weekdays,
      hasRepeatEnd: !!event.repeatUntil,
      repeatEndDate: event.repeatUntil ? dayKeyOf(new Date(event.repeatUntil)) : "",
    };
  }
  const day = defaults?.day;
  const start = defaults?.start ?? (!day || isToday(day)
    ? startOfHour(addHours(new Date(), 1))
    : set(day, { hours: 9, minutes: 0, seconds: 0, milliseconds: 0 }));
  const end = addHours(start, 1);
  return {
    title: defaults?.title ?? "",
    description: "",
    location: "",
    color: "blue",
    allDay: false,
    startDate: dayKeyOf(start),
    startTime: timeOf(start),
    endDate: dayKeyOf(end),
    endTime: timeOf(end),
    remind: "30",
    repeat: "none",
    interval: 1,
    weekdays: [],
    hasRepeatEnd: false,
    repeatEndDate: "",
  };
}

function toInput(v: EventFormValues): EventInput {
  const start = combineDateTime(v.startDate, v.allDay ? "00:00" : v.startTime);
  const end = v.allDay ? addDays(combineDateTime(v.endDate, "00:00"), 1) : combineDateTime(v.endDate, v.endTime);
  const repeats = v.repeat !== "none";
  return {
    all_day: v.allDay,
    start_at: start.toISOString(),
    end_at: end.toISOString(),
    time_zone: userTimeZone(),
    remind_minutes: v.remind === "none" ? null : Number(v.remind),
    repeat: v.repeat,
    interval: repeats ? v.interval : 1,
    weekdays: v.repeat === "weekly" ? v.weekdays : [],
    repeat_until: repeats && v.hasRepeatEnd ? endOfDay(parseISO(v.repeatEndDate)).toISOString() : null,
  };
}

export function EventFormDialog({ open, onOpenChange, event, defaults }: EventFormDialogProps) {
  const { t } = useTranslation();
  const isEdit = !!event;
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();
  const isPending = createEvent.isPending || updateEvent.isPending;

  const [moreOpen, setMoreOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { register, control, handleSubmit, reset, setValue, getValues, formState: { errors } } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: defaultValues(event, defaults),
  });

  // refill whenever the dialog opens
  useEffect(() => {
    if (!open) return;
    reset(defaultValues(event, defaults));
    setMoreOpen(!!event && (!!event.description || event.repeat !== "none" || event.color !== "blue"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, event]);

  const [allDay, startDate, startTime, endDate, endTime, repeat, interval, weekdays, hasRepeatEnd, repeatEndDate, color, description] = useWatch({
    control,
    name: ["allDay", "startDate", "startTime", "endDate", "endTime", "repeat", "interval", "weekdays", "hasRepeatEnd", "repeatEndDate", "color", "description"],
  });

  // an error inside the folded part must be visible, or Save looks broken
  useEffect(() => {
    if (errors.interval || errors.repeatEndDate) setMoreOpen(true);
  }, [errors.interval, errors.repeatEndDate]);

  /** Moving the start moves the end with it, so the length stays the same. */
  const setStart = (date: string, time: string) => {
    const v = getValues();
    if (v.allDay) {
      const days = Math.max(0, differenceInCalendarDays(parseISO(v.endDate), parseISO(v.startDate)));
      setValue("startDate", date, { shouldValidate: true });
      setValue("endDate", dayKeyOf(addDays(parseISO(date), days)), { shouldValidate: true });
      return;
    }
    const oldStart = combineDateTime(v.startDate, v.startTime);
    const minutes = differenceInMinutes(combineDateTime(v.endDate, v.endTime), oldStart);
    const end = addMinutes(combineDateTime(date, time), minutes > 0 ? minutes : 60);
    setValue("startDate", date, { shouldValidate: true });
    setValue("startTime", time, { shouldValidate: true });
    setValue("endDate", dayKeyOf(end), { shouldValidate: true });
    setValue("endTime", timeOf(end), { shouldValidate: true });
  };

  const setRepeat = (value: EventRepeat) => {
    setValue("repeat", value);
    // weekly starts on the start day's weekday
    if (value === "weekly" && weekdays.length === 0 && startDate) setValue("weekdays", [parseISO(startDate).getDay()]);
  };

  const toggleWeekday = (day: number) => {
    const next = weekdays.includes(day) ? weekdays.filter((d) => d !== day) : [...weekdays, day];
    setValue("weekdays", next.length ? next : weekdays); // keep at least one
  };

  const close = () => onOpenChange(false);

  const onSubmit = (values: EventFormValues) => {
    const base: EventInput = {
      title: values.title.trim(),
      description: values.description.trim() || null,
      location: values.location.trim() || null,
      color: values.color,
    };
    if (isEdit) {
      const before = defaultValues(event, undefined);
      const scheduleChanged = SCHEDULE_FIELDS.some((k) => JSON.stringify(before[k]) !== JSON.stringify(values[k]));
      // an unchanged schedule isn't sent, so renaming doesn't re-arm a reminder that already went out
      updateEvent.mutate(
        { id: event.id, ...base, ...(scheduleChanged && toInput(values)) },
        { onSuccess: () => { toast.success(t("events.toast.updated")); close(); } },
      );
    } else {
      createEvent.mutate(
        { ...base, ...toInput(values) },
        { onSuccess: () => { toast.success(t("events.toast.created")); close(); } },
      );
    }
  };

  const summary = describeRepeat({ repeat, interval: interval || 1, weekdays });
  const extras = [!!description && t("events.form.details"), repeat !== "none" && t("events.form.repeat"), color !== "blue" && t("events.form.color")]
    .filter(Boolean) as string[];
  const scheduleError = errors.startDate ?? errors.startTime ?? errors.endDate ?? errors.endTime;

  return (
    <>
      <ResponsiveModal
        open={open}
        onOpenChange={onOpenChange}
        preventOutsideClose
        title={<span className="text-lg font-semibold leading-none">{isEdit ? t("events.form.editTitle") : t("events.form.newTitle")}</span>}
        description={t("events.form.description")}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col">
          <ModalBody className="space-y-4">
            <div>
              <Input
                placeholder={t("events.form.titlePlaceholder")}
                autoFocus={!isEdit}
                aria-label={t("events.form.title")}
                dir="auto"
                className="h-11 text-base md:text-base"
                {...register("title")}
              />
              {errors.title && <p className="mt-1.5 text-xs font-medium text-destructive">{errors.title.message}</p>}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="event-all-day">{t("events.form.allDay")}</Label>
                <Controller
                  control={control}
                  name="allDay"
                  render={({ field }) => <Switch id="event-all-day" checked={field.value} onCheckedChange={field.onChange} />}
                />
              </div>

              <div className="grid grid-cols-[3.5rem_1fr] items-center gap-x-2 gap-y-2">
                <span className="text-sm text-muted-foreground">{t("events.form.starts")}</span>
                <div className={cn("grid gap-2", !allDay && "grid-cols-[1fr_8.5rem]")}>
                  <DatePicker
                    aria-label={t("events.form.startDate")}
                    value={startDate}
                    onChange={(day) => setStart(day, startTime)}
                  />
                  {!allDay && (
                    <TimePicker
                      aria-label={t("events.form.startTime")}
                      value={startTime}
                      onChange={(time) => time && setStart(startDate, time)}
                      required
                    />
                  )}
                </div>

                <span className="text-sm text-muted-foreground">{t("events.form.ends")}</span>
                <div className={cn("grid gap-2", !allDay && "grid-cols-[1fr_8.5rem]")}>
                  <DatePicker
                    aria-label={t("events.form.endDate")}
                    value={endDate}
                    min={startDate}
                    onChange={(day) => setValue("endDate", day, { shouldValidate: true })}
                  />
                  {!allDay && (
                    <TimePicker
                      aria-label={t("events.form.endTime")}
                      value={endTime}
                      onChange={(time) => time && setValue("endTime", time, { shouldValidate: true })}
                      required
                    />
                  )}
                </div>
              </div>
              {scheduleError && <p className="text-xs font-medium text-destructive">{scheduleError.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="event-location">{t("events.form.location")}</Label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="event-location"
                  placeholder={t("events.form.locationPlaceholder")}
                  dir="auto"
                  className="ps-9"
                  {...register("location")}
                />
              </div>
              {errors.location && <p className="mt-1.5 text-xs font-medium text-destructive">{errors.location.message}</p>}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5"><Bell className="size-3.5" /> {t("events.form.remind")}</Label>
              <Controller
                control={control}
                name="remind"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {REMIND_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <MoreOptions open={moreOpen} onOpenChange={setMoreOpen} summary={extras}>
              <div className="space-y-2">
                <Label htmlFor="event-details">{t("events.form.details")}</Label>
                <Textarea
                  id="event-details"
                  placeholder={t("events.form.detailsPlaceholder")}
                  rows={2}
                  dir="auto"
                  className="max-h-40"
                  {...register("description")}
                />
                {errors.description && <p className="mt-1.5 text-xs font-medium text-destructive">{errors.description.message}</p>}
              </div>

              <div className="space-y-2">
                <Label>{t("events.form.color")}</Label>
                <div className="flex flex-wrap gap-2">
                  {EVENT_COLOR_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setValue("color", c)}
                      aria-label={EVENT_COLORS[c].label}
                      aria-pressed={color === c}
                      title={EVENT_COLORS[c].label}
                      className={cn(
                        "size-6 cursor-pointer rounded-full ring-offset-2 ring-offset-background transition",
                        EVENT_COLORS[c].solid,
                        color === c ? "ring-2 ring-foreground/60" : "hover:scale-110",
                      )}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-1.5"><Repeat className="size-3.5" /> {t("events.form.repeat")}</Label>
                <Controller
                  control={control}
                  name="repeat"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={(v) => setRepeat(v as EventRepeat)}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {(Object.keys(REPEAT_LABELS) as EventRepeat[]).map((r) => (
                          <SelectItem key={r} value={r}>{REPEAT_LABELS[r]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />

                {repeat !== "none" && (
                  <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">{t("events.form.every")}</span>
                      <Input type="number" min={1} max={365} className="h-8 w-16" {...register("interval", { valueAsNumber: true })} />
                      <span className="text-muted-foreground">{t(UNIT[repeat], { count: interval > 1 ? interval : 1 })}</span>
                    </div>
                    {errors.interval && <p className="text-xs font-medium text-destructive">{errors.interval.message}</p>}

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
                      <span className="text-muted-foreground">{t("events.form.repeatEnds")}</span>
                      {([false, true] as const).map((value) => (
                        <button
                          key={String(value)}
                          type="button"
                          onClick={() => setValue("hasRepeatEnd", value)}
                          className={cn(
                            "cursor-pointer rounded-full border px-2.5 py-0.5 text-xs",
                            hasRepeatEnd === value ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground",
                          )}
                        >
                          {value ? t("events.form.onDate") : t("events.form.never")}
                        </button>
                      ))}
                      {hasRepeatEnd && (
                        <DatePicker
                          aria-label={t("events.form.repeatEndDate")}
                          value={repeatEndDate}
                          min={startDate}
                          onChange={(day) => setValue("repeatEndDate", day, { shouldValidate: true })}
                          className="h-8 w-40"
                        />
                      )}
                    </div>
                    {errors.repeatEndDate && <p className="text-xs font-medium text-destructive">{errors.repeatEndDate.message}</p>}
                    {summary && <p className="text-[11px] text-muted-foreground">{summary}</p>}
                  </div>
                )}
              </div>
            </MoreOptions>

            {isEdit && event.repeat !== "none" && (
              <p className="text-xs text-muted-foreground">{t("events.form.seriesNote")}</p>
            )}
          </ModalBody>

          <ModalActions
            submitLabel={isEdit ? t("common.save") : t("common.create")}
            busy={isPending}
            onCancel={close}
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
        title={t("events.form.deleteTitle")}
        description={t(event?.repeat !== "none" ? "events.form.deleteSeriesBody" : "events.form.deleteBody", { title: event?.title ?? "" })}
        acceptButtonText={t("common.delete")}
        AcceptButtonVariant="danger"
        onConfirm={() => event && deleteEvent.mutate(event.id, {
          onSuccess: () => { toast.success(t("events.toast.deleted")); close(); },
        })}
      />
    </>
  );
}
