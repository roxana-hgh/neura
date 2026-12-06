import { useState } from "react";
import { format, parseISO } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Matcher } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import DatePresets from "@/components/shared/DatePresets";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useWeekStartsOn } from "@/hooks/useWeekStartsOn";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  id?: string;
  /** Selected day as "yyyy-MM-dd", or "" for none */
  value: string;
  onChange: (dayKey: string) => void;
  /** Days before this "yyyy-MM-dd" can't be picked */
  min?: string;
  /** Days after this "yyyy-MM-dd" can't be picked */
  max?: string;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
}

/** One day ("yyyy-MM-dd"): an outline button that opens the calendar (+ quick picks) in a popover and closes once a day is picked. */
function DatePicker({
  id, value, onChange, min, max, placeholder, className, "aria-label": ariaLabel,
}: DatePickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const weekStartsOn = useWeekStartsOn();
  const selected = value ? parseISO(value) : undefined;

  // nothing picked yet: open on the first (or last) month that has a pickable day
  const defaultMonth = selected ?? (min ? parseISO(min) : max ? parseISO(max) : undefined);
  const disabled: Matcher[] = [];
  if (min) disabled.push({ before: parseISO(min) });
  if (max) disabled.push({ after: parseISO(max) });

  const pick = (date: Date) => {
    onChange(format(date, "yyyy-MM-dd"));
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          aria-label={ariaLabel}
          className={cn("w-full justify-start text-start font-normal", !value && "text-muted-foreground", className)}
        >
          <CalendarIcon />
          {value || (placeholder ?? t("common.pickDate"))}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="max-h-(--radix-popover-content-available-height) w-[min(20rem,calc(100vw-1rem))] overflow-y-auto rounded-2xl p-0 [scrollbar-width:thin]"
        align="start"
        collisionPadding={8}
      >
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={defaultMonth}
          weekStartsOn={weekStartsOn}
          disabled={disabled}
          onSelect={(date) => date && pick(date)}
        />
        <DatePresets
          className="border-t border-border/70 p-3"
          onPick={pick}
          isDisabled={(date) => {
            const key = format(date, "yyyy-MM-dd");
            return (!!min && key < min) || (!!max && key > max);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

export default DatePicker;
