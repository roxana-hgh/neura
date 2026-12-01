import type { DateRangeFilter, FocusSessionTag } from "@/features/focus/types/focusSession";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TAG_COLORS, TAG_LABELS } from "@/features/focus/utils/time";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n/i18n";

const RANGES: { value: DateRangeFilter; label: string }[] = [
  { value: "today", get label() { return i18n.t("focus.filters.today"); } },
  { value: "week", get label() { return i18n.t("focus.filters.week"); } },
  { value: "month", get label() { return i18n.t("focus.filters.month"); } },
  { value: "all", get label() { return i18n.t("focus.filters.all"); } },
];
const TAGS: FocusSessionTag[] = ["work", "personal", "study", "break", "other"];

interface Props {
  range: DateRangeFilter;
  onRangeChange: (r: DateRangeFilter) => void;
  tag: FocusSessionTag | "all";
  onTagChange: (t: FocusSessionTag | "all") => void;
}

function SessionFilters({ range, onRangeChange, tag, onTagChange }: Props) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
      <div className="inline-flex items-center gap-1 rounded-full border bg-muted/50 p-1">
        {RANGES.map((r) => (
          <button
            key={r.value}
            type="button"
            onClick={() => onRangeChange(r.value)}
            className={cn(
              "cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors",
              range === r.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      <Select value={tag} onValueChange={(v) => onTagChange(v as FocusSessionTag | "all")}>
        <SelectTrigger size="sm" className="w-36">
          <SelectValue placeholder={t("focus.filters.category")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t("focus.filters.allCategories")}</SelectItem>
          {TAGS.map((t) => (
            <SelectItem key={t} value={t}>
              <span className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${TAG_COLORS[t]}`} />
                {TAG_LABELS[t]}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default SessionFilters;
