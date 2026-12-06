/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from "react";
import { parse as parseNaturalDate } from "chrono-node";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Folder, Plus } from "lucide-react";
import { format, isBefore, isToday, isTomorrow, startOfToday } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import DatePresets from "@/components/shared/DatePresets";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { TaskSchema } from "@/features/tasks/schemas/task.schema";
import type { TaskFormInput, TaskFormValues } from "@/features/tasks/schemas/task.schema";
import type { Task } from "@/features/tasks/types/task";
import { useTasksStore } from "@/features/tasks/stores/tasksStore";
import { getListColorClass } from "@/features/tasks/utils/colorMapper";
import { PRIORITY_STYLES } from "@/features/tasks/utils/calendar";
import { useTaskTags } from "@/features/tasks/hooks/useTaskTags";
import TagChip from "@/features/tasks/components/tags/TagChip";
import TagPicker from "@/features/tasks/components/tags/TagPicker";
import TaskRepeatPicker, { type TaskRepeatValue } from "@/features/tasks/components/TaskRepeatPicker";
import { dueDay } from "@/features/tasks/utils/dueDate";
import { formatDueTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import TimePicker from "@/components/shared/TimePicker";
import { ModalActions, ModalBody } from "@/components/shared/ResponsiveModal";
import MoreOptions from "@/components/shared/MoreOptions";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n/i18n";

interface IProps {
  initialValues?: Partial<Task>;
  // defaultListId: the list to pre-select when opening the form.
  // Pass the current list's id when opening from a list page,
  // or null / undefined when opening from the "All Tasks" page.
  defaultListId?: string | number | null;
  onSubmit: (task: TaskFormValues) => void;
  submitLabel: string;
  /** Mutation state from the caller. Without it the button spins after the first submit. */
  isPending?: boolean;
  /** Adds a Cancel button next to Save (hidden on phones, where ✕ / swipe-down close) */
  onCancel?: () => void;
}

function formatDateValue(value: Date | null | undefined): string {
  return value ? format(value, "yyyy-MM-dd") : "";
}

/** "Today", "Tomorrow" or "Tue, Nov 10", plus " · 2:30 PM" when a time is set */
function formatDueChip(date: Date | undefined, time: string | null): string {
  if (!date) return i18n.t("tasks.form.dueDate");
  const day = isToday(date)
    ? i18n.t("tasks.due.today")
    : isTomorrow(date)
      ? i18n.t("tasks.due.tomorrow")
      : format(date, "EEE, MMM d");
  return time ? `${day} · ${formatDueTime(time)}` : day;
}

const chipClass = "h-7 gap-1.5 px-3 text-xs font-normal";

function TaskForm({ initialValues, defaultListId, onSubmit, submitLabel, isPending, onCancel }: IProps) {
  const { t } = useTranslation();
  const lists = useTasksStore((s) => s.lists);
  const { data: allTags } = useTaskTags();
  // the task's own tags render right away, before GET /tasks/tags answers
  const tagsById = new Map([...(initialValues?.tags ?? []), ...(allTags ?? [])].map((t) => [t.id, t]));

  const [dateOpen, setDateOpen] = useState(false);
  const initialDay = initialValues?.due_date ? dueDay({ due_date: initialValues.due_date }) : null;
  const [dateInput, setDateInput] = useState<string>(formatDateValue(initialDay));
  const [date, setDate] = useState<Date | undefined>(initialDay ?? undefined);
  const [loader, setLoader] = useState(false);
  const busy = isPending ?? loader;

  // "More options" starts open when it already holds something (editing, or prefilled from a brainstorm)
  const [moreOpen, setMoreOpen] = useState(
    () =>
      !!initialValues?.description ||
      !!initialValues?.tags?.length ||
      (!!initialValues?.repeat && initialValues.repeat !== "none"),
  );

  // Resolve the effective default list_id:
  // 1. If editing an existing task, use its own list_id
  // 2. Otherwise fall back to defaultListId (the page we're on)
  const effectiveListId =
    initialValues?.list_id !== undefined
      ? initialValues.list_id
      : (defaultListId ?? null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<TaskFormInput, unknown, TaskFormValues>({
    resolver: zodResolver(TaskSchema),
    defaultValues: {
      title: initialValues?.title ?? "",
      priority: initialValues?.priority ?? "medium",
      description: initialValues?.description ?? null,
      due_date: initialValues?.due_date ?? null,
      due_time: initialValues?.due_time ?? null,
      list_id: effectiveListId,
      tag_ids: initialValues?.tags?.map((t) => t.id) ?? [],
      repeat: initialValues?.repeat ?? "none",
      repeat_interval: initialValues?.repeat_interval ?? 1,
      repeat_weekdays: initialValues?.repeat_weekdays ?? [],
      repeat_until: initialValues?.repeat_until ? initialValues.repeat_until.slice(0, 10) : null,
    },
  });

  // Sync date picker if initialValues change (e.g. edit modal opens)
  useEffect(() => {
    const day = initialValues?.due_date ? dueDay({ due_date: initialValues.due_date }) : null;
    setDateInput(formatDateValue(day));
    setDate(day ?? undefined);
  }, [initialValues?.due_date]);

  // an error inside the folded part must be visible, or Save looks broken
  useEffect(() => {
    if (errors.description || errors.repeat_interval) setMoreOpen(true);
  }, [errors.description, errors.repeat_interval]);

  const dueTime = useWatch({ control, name: "due_time" }) ?? null;
  const setDueTime = (time: string | null) => setValue("due_time", time, { shouldDirty: true });
  const priority = useWatch({ control, name: "priority" }) ?? "medium";
  const listId = useWatch({ control, name: "list_id" });
  const tagIds = useWatch({ control, name: "tag_ids" }) ?? [];
  const description = useWatch({ control, name: "description" });

  const [repeat, repeatInterval, repeatWeekdays, repeatUntil] = useWatch({
    control,
    name: ["repeat", "repeat_interval", "repeat_weekdays", "repeat_until"],
  });
  const repeatValue: TaskRepeatValue = {
    repeat: repeat ?? "none",
    interval: repeatInterval ?? 1,
    weekdays: repeatWeekdays ?? [],
    until: repeatUntil ?? null,
  };
  const setRepeat = (next: TaskRepeatValue) => {
    // a repeating task needs a due date: start today when none is picked
    if (next.repeat !== "none" && !date) {
      const today = new Date();
      setDate(today);
      setDateInput(formatDateValue(today));
    }
    setValue("repeat", next.repeat, { shouldDirty: true });
    setValue("repeat_interval", next.interval, { shouldDirty: true, shouldValidate: true });
    setValue("repeat_weekdays", next.weekdays, { shouldDirty: true });
    setValue("repeat_until", next.until, { shouldDirty: true });
  };

  const onValidSubmit = (data: TaskFormValues) => {
    setLoader(true);

    onSubmit({
      ...data,
      due_date: date ? format(date, "yyyy-MM-dd") : null,
      // a time only makes sense on a date
      due_time: date ? data.due_time : null,
      list_id: data.list_id,
      // so does repeating (the API clears it without a date too)
      ...(date && data.repeat && data.repeat !== "none"
        ? {
            repeat: data.repeat,
            repeat_interval: data.repeat_interval ?? 1,
            repeat_weekdays: data.repeat === "weekly" ? data.repeat_weekdays : [],
            repeat_until: data.repeat_until || null,
          }
        : { repeat: "none" as const }),
    });
  };

  const currentList = listId != null ? lists.find((l) => String(l.id) === String(listId)) : undefined;

  // what the folded part holds, so it isn't a black box
  const extras = [
    repeatValue.repeat !== "none" && t("tasks.repeat.label"),
    tagIds.length > 0 && t("tasks.form.tagCount", { count: tagIds.length }),
    !!description && t("tasks.form.description"),
  ].filter(Boolean) as string[];

  return (
    <form
      onSubmit={handleSubmit(onValidSubmit)}
      onKeyDown={(e) => {
        // Ctrl/⌘ + Enter saves from anywhere, including the description
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          void handleSubmit(onValidSubmit)();
        }
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <ModalBody className="space-y-4">
        {/* ── Title ── */}
        <div>
          <Label htmlFor="task-title" className="sr-only">
            {t("tasks.form.title")}
          </Label>
          <Input
            id="task-title"
            {...register("title")}
            autoFocus
            autoComplete="off"
            enterKeyHint="done"
            placeholder={t("tasks.form.titlePlaceholder")}
            className="h-11 text-base md:text-base"
          />
          {errors.title && <p className="mt-1.5 text-xs font-medium text-destructive">{errors.title.message}</p>}
        </div>

        {/* ── The three fields people actually set: date, priority, list ── */}
        <div className="flex flex-wrap gap-2">
          {/* Date + time */}
          <Popover open={dateOpen} onOpenChange={setDateOpen} modal>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className={cn(chipClass, date && "border-primary/40 bg-primary/5")}
                aria-label={t("tasks.form.dueDate")}
              >
                <CalendarIcon className="size-3.5" />
                {formatDueChip(date, dueTime)}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="max-h-(--radix-popover-content-available-height) w-[min(20rem,calc(100vw-1rem))] space-y-3 overflow-y-auto rounded-2xl p-3 [scrollbar-width:thin]"
              align="start"
              sideOffset={8}
              collisionPadding={8}
            >
              <Input
                value={dateInput}
                placeholder={t("tasks.form.datePlaceholder")}
                aria-label={t("tasks.form.typeDate")}
                autoComplete="off"
                onChange={(e) => {
                  const nextValue = e.target.value;
                  setDateInput(nextValue);

                  if (!nextValue) {
                    setDate(undefined);
                    return;
                  }

                  // "tomorrow 5pm" also fills the time; "tomorrow" alone leaves it as it was
                  const [result] = parseNaturalDate(nextValue);
                  // no due dates in the past ("yesterday" picks nothing)
                  const parsed = result?.date();
                  setDate(parsed && !isBefore(parsed, startOfToday()) ? parsed : undefined);
                  if (result?.start.isCertain("hour")) {
                    setDueTime(format(result.date(), "HH:mm"));
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setDateOpen(false);
                  }
                }}
              />
              <Calendar
                mode="single"
                selected={date}
                defaultMonth={date}
                disabled={{ before: startOfToday() }}
                onSelect={(selected) => {
                  setDate(selected);
                  setDateInput(formatDateValue(selected));
                }}
                className="p-0"
              />
              <DatePresets
                onPick={(picked) => {
                  setDate(picked);
                  setDateInput(formatDateValue(picked));
                }}
              />
              <div>
                <Label className="mb-1.5 block text-xs text-muted-foreground">
                  {date ? t("tasks.form.timeOptional") : t("tasks.form.pickDateFirst")}
                </Label>
                <TimePicker
                  value={date ? dueTime : null}
                  onChange={setDueTime}
                  disabled={!date}
                  hint={t("tasks.form.dueBy")}
                  placeholder={t("tasks.form.allDay")}
                  aria-label={t("tasks.form.deadlineTime")}
                />
                {errors.due_time && <p className="mt-1.5 text-xs font-medium text-destructive">{errors.due_time.message}</p>}
              </div>
              <div className="flex items-center justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!date}
                  onClick={() => {
                    setDate(undefined);
                    setDateInput("");
                    setDueTime(null);
                  }}
                >
                  {t("common.clear")}
                </Button>
                <Button type="button" size="sm" onClick={() => setDateOpen(false)}>
                  {t("common.done")}
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* Priority */}
          <Controller
            name="priority"
            control={control}
            render={({ field }) => (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline" className={chipClass} aria-label={t("tasks.priority.label")}>
                    <span className={cn("size-2 rounded-full", PRIORITY_STYLES[priority].dot)} />
                    {PRIORITY_STYLES[priority].label}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuRadioGroup value={field.value} onValueChange={field.onChange}>
                    {(["high", "medium", "low"] as const).map((p) => (
                      <DropdownMenuRadioItem key={p} value={p}>
                        <span className={cn("me-2 inline-block size-2 rounded-full", PRIORITY_STYLES[p].dot)} />
                        {PRIORITY_STYLES[p].label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          />

          {/* List */}
          <Controller
            name="list_id"
            control={control}
            render={({ field }) => (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(chipClass, "max-w-48")}
                    aria-label={t("tasks.form.list")}
                  >
                    {currentList ? (
                      <span className={cn("size-2 shrink-0 rounded-full", getListColorClass(currentList.color))} />
                    ) : (
                      <Folder className="size-3.5" />
                    )}
                    <span className="truncate">{currentList?.name ?? t("tasks.form.noList")}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="max-h-64 overflow-y-auto">
                  <DropdownMenuRadioGroup
                    // radio values are strings: null becomes the sentinel "none" and back
                    value={field.value != null ? String(field.value) : "none"}
                    onValueChange={(val) => field.onChange(val === "none" ? null : val)}
                  >
                    <DropdownMenuRadioItem value="none">
                      <span className="text-muted-foreground">{t("tasks.form.noList")}</span>
                    </DropdownMenuRadioItem>
                    {lists.map((list) => (
                      <DropdownMenuRadioItem key={list.id} value={String(list.id)}>
                        <span className={cn("me-2 inline-block size-2 rounded-full", getListColorClass(list.color))} />
                        {list.name}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          />
        </div>
        {errors.priority && <p className="text-xs font-medium text-destructive">{errors.priority.message}</p>}
        {errors.list_id && <p className="text-xs font-medium text-destructive">{errors.list_id.message}</p>}

        {/* ── Everything else is one tap away ── */}
        <MoreOptions open={moreOpen} onOpenChange={setMoreOpen} summary={extras}>
            {/* Repeat */}
            <TaskRepeatPicker
              value={repeatValue}
              onChange={setRepeat}
              dueDate={date}
              error={errors.repeat_interval?.message}
            />

            {/* Tags */}
            <div>
              <Label className="mb-2">{t("tasks.form.tags")}</Label>
              <Controller
                name="tag_ids"
                control={control}
                render={({ field }) => {
                  const ids = field.value ?? [];
                  return (
                    <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-xl border border-input bg-card px-2 py-1.5 shadow-xs transition-colors hover:border-foreground/20 dark:bg-input/20">
                      {ids.map((id) => {
                        const tag = tagsById.get(id);
                        return tag ? (
                          <TagChip
                            key={id}
                            tag={tag}
                            onRemove={() => field.onChange(ids.filter((x) => x !== id))}
                          />
                        ) : null;
                      })}
                      <TagPicker
                        selectedIds={ids}
                        onChange={field.onChange}
                        trigger={
                          <button
                            type="button"
                            className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full px-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          >
                            <Plus className="size-3" />
                            {ids.length ? t("common.add") : t("tasks.form.addTags")}
                          </button>
                        }
                      />
                    </div>
                  );
                }}
              />
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="task-description" className="mb-2">
                {t("tasks.form.description")}
              </Label>
              <Textarea
                id="task-description"
                {...register("description")}
                placeholder={t("tasks.form.descriptionPlaceholder")}
                className="max-h-40"
              />
              {errors.description && (
                <p className="mt-1.5 text-xs font-medium text-destructive">{errors.description.message}</p>
              )}
            </div>
        </MoreOptions>
      </ModalBody>

      <ModalActions submitLabel={submitLabel} busy={busy} onCancel={onCancel} />
    </form>
  );
}

export default TaskForm;
