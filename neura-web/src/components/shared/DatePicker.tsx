import { useState } from "react";
import { format, parseISO } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Matcher } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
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

/** One day ("yyyy-MM-dd"): an outline button that opens the calendar in a popover and closes once a day is picked. */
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

  return (
    <Popover open={open} onOpenChange={setOpen}>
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
      <PopoverContent className="w-auto overflow-hidden p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={defaultMonth}
          captionLayout="dropdown"
          weekStartsOn={weekStartsOn}
          disabled={disabled}
          onSelect={(date) => {
            if (!date) return;
            onChange(format(date, "yyyy-MM-dd"));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

export default DatePicker;
