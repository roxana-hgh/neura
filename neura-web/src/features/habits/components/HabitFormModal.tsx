import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Check } from "lucide-react";
import ResponsiveModal, { ModalActions, ModalBody } from "@/components/shared/ResponsiveModal";
import MoreOptions from "@/components/shared/MoreOptions";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DatePicker from "@/components/shared/DatePicker";
import { useCreateHabit, useUpdateHabit } from "@/features/habits/hooks/useHabits";
import { HABIT_COLORS, habitFormSchema, type HabitFormValues } from "@/features/habits/schemas/habit.schema";
import {
  daysToDurationInput, fromDayKey, lastDayKey, toDayKey, unitToDays,
} from "@/features/habits/lib/habitDate";
import type { DurationUnit, Habit } from "@/features/habits/types/habit";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n/i18n";

interface Preset {
  days: number | null;
}

const PRESETS: Preset[] = [{ days: null }, { days: 7 }, { days: 21 }, { days: 30 }, { days: 66 }];

const presetLabel = ({ days }: Preset) =>
  days === null
    ? i18n.t("habits.form.forever")
    : days === 7
      ? i18n.t("habits.units.week", { count: 1 })
      : i18n.t("habits.units.day", { count: days });

function defaultValues(habit: Habit | null): HabitFormValues {
  const duration = habit?.durationDays != null ? daysToDurationInput(habit.durationDays) : null;
  return {
    title: habit?.title ?? "",
    color: habit?.color ?? HABIT_COLORS[0],
    startDate: habit?.startKey ?? toDayKey(new Date()),
    hasDuration: duration !== null,
    durationValue: duration?.value ?? 21,
    durationUnit: duration?.unit ?? "day",
  };
}

interface HabitFormModalProps {
  /** null = create a new habit */
  habit: Habit | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function HabitFormModal({ habit, open, onOpenChange }: HabitFormModalProps) {
  const { t } = useTranslation();
  const isEdit = habit !== null;
  const createHabit = useCreateHabit();
  const updateHabit = useUpdateHabit();
  const isPending = createHabit.isPending || updateHabit.isPending;

  const { register, control, handleSubmit, reset, setValue, formState: { errors } } = useForm<HabitFormValues>({
    resolver: zodResolver(habitFormSchema),
    defaultValues: defaultValues(habit),
  });

  const [moreOpen, setMoreOpen] = useState(false);

  // refill whenever the dialog opens (new habit or a different one to edit)
  useEffect(() => {
    if (!open) return;
    reset(defaultValues(habit));
    // the start date is only worth a look when it isn't today
    setMoreOpen(!!habit && habit.startKey !== toDayKey(new Date()));
  }, [open, habit, reset]);

  useEffect(() => {
    if (errors.startDate) setMoreOpen(true);
  }, [errors.startDate]);

  const [color, startDate, hasDuration, durationValue, durationUnit] = useWatch({
    control,
    name: ["color", "startDate", "hasDuration", "durationValue", "durationUnit"],
  });

  const durationDays = hasDuration ? unitToDays(durationUnit, durationValue || 1) : null;
  const lastKey = startDate ? lastDayKey(startDate, durationDays) : null;
  const todayKey = toDayKey(new Date());

  const applyPreset = (preset: Preset) => {
    setValue("hasDuration", preset.days !== null);
    if (preset.days !== null) {
      const { value, unit } = daysToDurationInput(preset.days);
      setValue("durationValue", value, { shouldValidate: true });
      setValue("durationUnit", unit);
    }
  };

  const onSubmit = (values: HabitFormValues) => {
    const input = {
      title: values.title.trim(),
      color: values.color,
      startDate: values.startDate,
      durationDays: values.hasDuration ? unitToDays(values.durationUnit, values.durationValue) : null,
    };
    const onSuccess = () => {
      toast.success(isEdit ? t("habits.toast.updated") : t("habits.toast.created"));
      onOpenChange(false);
    };
    if (isEdit) updateHabit.mutate({ id: habit.id, ...input }, { onSuccess });
    else createHabit.mutate(input, { onSuccess });
  };

  const summary = startDate && startDate !== todayKey ? [t("habits.form.starts", { date: format(fromDayKey(startDate), "MMM d") })] : [];

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      preventOutsideClose
      title={<span className="text-lg font-semibold leading-none">{isEdit ? t("habits.form.editTitle") : t("habits.form.newTitle")}</span>}
      description={isEdit ? t("habits.form.editDescription") : t("habits.form.newDescription")}
      headerExtra={
        <p className="text-sm text-muted-foreground">
          {isEdit ? t("habits.form.editHint") : t("habits.form.newHint")}
        </p>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col">
        <ModalBody className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="habit-title">{t("habits.form.title")}</Label>
            <Input id="habit-title" placeholder={t("habits.form.titlePlaceholder")} autoFocus {...register("title")} />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>{t("habits.form.duration")}</Label>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => {
                const active = p.days === null ? !hasDuration : hasDuration && durationDays === p.days;
                return (
                  <button
                    key={p.days ?? "forever"}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
                    )}
                  >
                    {presetLabel(p)}
                  </button>
                );
              })}
              {!hasDuration ? (
                <button
                  type="button"
                  onClick={() => setValue("hasDuration", true)}
                  className="rounded-full border border-dashed border-border px-3 py-1 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {t("habits.form.custom")}
                </button>
              ) : null}
            </div>

            {hasDuration && (
              <div className="flex items-center gap-2 pt-1">
                <Input
                  type="number"
                  min={1}
                  max={999}
                  className="w-20"
                  {...register("durationValue", { valueAsNumber: true })}
                />
                <Controller
                  control={control}
                  name="durationUnit"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={(v) => field.onChange(v as DurationUnit)}>
                      <SelectTrigger className="w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="day">{t("habits.form.days")}</SelectItem>
                        <SelectItem value="week">{t("habits.form.weeks")}</SelectItem>
                        <SelectItem value="month">{t("habits.form.months")}</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            )}
            {errors.durationValue && <p className="text-xs text-destructive">{errors.durationValue.message}</p>}

            {startDate && (
              <p className="text-[11px] text-muted-foreground">
                {lastKey
                  ? t("habits.form.tracksRange", {
                      start: format(fromDayKey(startDate), "MMM d"),
                      end: format(fromDayKey(lastKey), "MMM d, yyyy"),
                      count: durationDays ?? 0,
                    })
                  : t("habits.form.tracksForever", { date: format(fromDayKey(startDate), "MMM d, yyyy") })}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{t("habits.form.color")}</Label>
            <div className="flex flex-wrap gap-2">
              {HABIT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setValue("color", c)}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full text-white transition cursor-pointer hover:scale-110",
                    color === c && "ring-2 ring-offset-2 ring-offset-background",
                  )}
                  style={{ backgroundColor: c, ["--tw-ring-color" as string]: c }}
                  aria-label={t("habits.form.colorLabel", { color: c })}
                  aria-pressed={color === c}
                >
                  {color === c && <Check className="size-3.5" strokeWidth={3} />}
                </button>
              ))}
            </div>
          </div>

          <MoreOptions open={moreOpen} onOpenChange={setMoreOpen} summary={summary}>
          <div className="space-y-2">
            <Label htmlFor="habit-start">{t("habits.form.startDate")}</Label>
            <DatePicker
              id="habit-start"
              value={startDate}
              max={todayKey}
              onChange={(day) => setValue("startDate", day, { shouldValidate: true })}
              className="w-44"
            />
            {errors.startDate && <p className="text-xs text-destructive">{errors.startDate.message}</p>}
            <p className="text-[11px] text-muted-foreground">{t("habits.form.startHint")}</p>
          </div>

          </MoreOptions>
        </ModalBody>

        <ModalActions
          submitLabel={isEdit ? t("common.saveChanges") : t("habits.form.create")}
          busy={isPending}
          onCancel={() => onOpenChange(false)}
        />
      </form>
    </ResponsiveModal>
  );
}
