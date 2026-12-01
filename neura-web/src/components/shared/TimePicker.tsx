import { useState } from "react";
import { Clock, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { formatDueTime, parseTimeInput, snapTime } from "@/lib/time";
import { cn } from "@/lib/utils";

interface TimePickerProps {
  /** "HH:mm" (24h), or null for none */
  value: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
  /** A time is required: no remove button, and emptying the field keeps the current time */
  required?: boolean;
  /** Helper line under the field once a time is set, e.g. "Due by" → "Due by 8:30 PM" */
  hint?: string;
  /** How "HH:mm" is shown in the field; it can still be typed as "930", "2:30 pm", … */
  formatTime?: (time: string) => string;
  placeholder?: string;
  "aria-label"?: string;
}

/** Time of day in one field, type it ("930", "14:30", "2:30 pm"); applies on Enter / blur and snaps to 5 minutes. */
function TimePicker({
  value,
  onChange,
  disabled,
  required,
  hint,
  formatTime = formatDueTime,
  placeholder,
  "aria-label": ariaLabel,
}: TimePickerProps) {
  const { t } = useTranslation();
  // null = not editing, the field shows the saved value
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? (value ? formatTime(value) : "");
  const parsed = draft?.trim() ? parseTimeInput(draft) : null;
  const invalid = !!draft?.trim() && !parsed;
  const prefix = hint ? `${hint} ` : "";

  const commit = () => {
    if (draft === null) return;
    if (!draft.trim()) {
      if (!required) onChange(null);
      setDraft(null);
    } else if (parsed) {
      onChange(snapTime(parsed));
      setDraft(null);
    }
    // unreadable: keep the text so it can be fixed
  };

  return (
    <div>
      <div className="relative">
        <Input
          value={text}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            } else if (e.key === "Escape" && draft !== null) {
              e.stopPropagation();
              setDraft(null);
            }
          }}
          placeholder={placeholder ?? t("common.time")}
          aria-label={ariaLabel ?? t("common.time")}
          aria-invalid={invalid}
          autoComplete="off"
          enterKeyHint="done"
          className="pe-9 tabular-nums"
        />
        {value && !disabled && draft === null && !required ? (
          <button
            type="button"
            aria-label={t("common.removeTime")}
            onClick={() => onChange(null)}
            className="absolute end-2 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        ) : (
          <Clock className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        )}
      </div>
      <p
        aria-live="polite"
        className={cn("mt-1 px-0.5 text-xs", invalid ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground")}
      >
        {invalid
          ? t("common.timeHintInvalid")
          : parsed
            ? `${prefix}${formatTime(snapTime(parsed))}`
            : value
              ? `${prefix}${formatTime(value)}`
              : t("common.timeHintEmpty")}
      </p>
    </div>
  );
}

export default TimePicker;
