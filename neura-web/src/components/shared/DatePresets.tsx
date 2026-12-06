import { addDays, startOfToday } from "date-fns";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PRESETS = [
  { key: "today", days: 0, span: "col-span-2" },
  { key: "tomorrow", days: 1, span: "col-span-2" },
  { key: "threeDays", days: 3, span: "col-span-2" },
  { key: "week", days: 7, span: "col-span-3" },
  { key: "twoWeeks", days: 14, span: "col-span-3" },
] as const;

interface DatePresetsProps {
  onPick: (date: Date) => void;
  /** Presets for which this returns true are disabled (e.g. outside min / max) */
  isDisabled?: (date: Date) => boolean;
  className?: string;
}

/** Quick picks under a calendar: Today · Tomorrow · 3 days / Week · 2 weeks. */
function DatePresets({ onPick, isDisabled, className }: DatePresetsProps) {
  const { t } = useTranslation();
  const today = startOfToday();

  return (
    <div className={cn("grid grid-cols-6 gap-2", className)}>
      {PRESETS.map(({ key, days, span }) => {
        const date = addDays(today, days);
        return (
          <Button
            key={key}
            type="button"
            variant="outline"
            disabled={isDisabled?.(date)}
            onClick={() => onPick(date)}
            className={cn(span, "rounded-lg font-semibold")}
          >
            {t(`common.datePresets.${key}`)}
          </Button>
        );
      })}
    </div>
  );
}

export default DatePresets;
