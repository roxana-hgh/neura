import { useState } from "react";
import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { CalendarClock, Flag, History, MessageSquare, Ruler, Sparkles, TrendingUp, X } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import SectionCard from "@/components/shared/SectionCard";
import { useAddGoalNote, useDeleteGoalLog } from "@/features/goals/hooks/useGoals";
import { METRIC_LABEL } from "@/features/goals/lib/goalPeriod";
import type { GoalBase, GoalLog, GoalMetric, GoalStatus } from "@/features/goals/types/goal";
import { STATUS_STYLES } from "@/features/goals/utils/goalStyles";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n/i18n";

const ICONS = {
  created: Sparkles,
  progress: TrendingUp,
  note: MessageSquare,
  status: Flag,
  extended: CalendarClock,
  metric_changed: Ruler,
} as const;

function describe(log: GoalLog, goal: GoalBase): string {
  const m = log.meta ?? {};
  const unit = goal.unit ? ` ${goal.unit}` : "";
  switch (log.type) {
    case "created": return i18n.t("goals.timeline.created");
    case "progress":
      return goal.metric === "manual" ? i18n.t("goals.timeline.progressSet", { value: log.value }) : `${m.from ?? "?"} → ${log.value}${unit}`;
    case "note": return i18n.t("goals.timeline.note");
    case "status": {
      const to = STATUS_STYLES[m.to as GoalStatus]?.label ?? m.to;
      return m.from === "completed" || m.from === "cancelled" ? i18n.t("goals.timeline.reopened", { status: STATUS_STYLES[m.from as GoalStatus]?.label ?? String(m.from) })
        : i18n.t("goals.timeline.marked", { status: String(to) });
    }
    case "extended": {
      const fmt = (k: unknown) => (typeof k === "string" ? format(parseISO(k), "MMM d") : "?");
      return i18n.t("goals.timeline.endDate", { from: fmt(m.from), to: fmt(m.to) });
    }
    case "metric_changed":
      return i18n.t("goals.timeline.measureChanged", { metric: METRIC_LABEL[m.to as GoalMetric] ?? String(m.to) });
  }
}

/** Progress history + quick journal notes. */
export function GoalTimeline({ goal, logs }: { goal: GoalBase; logs: GoalLog[] }) {
  const { t } = useTranslation();
  const addNote = useAddGoalNote();
  const deleteLog = useDeleteGoalLog();
  const [note, setNote] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim() || addNote.isPending) return;
    addNote.mutate({ id: goal.id, note: note.trim() }, { onSuccess: () => setNote("") });
  };

  return (
    <SectionCard icon={<History className="size-4 text-primary" />} title={t("goals.timeline.title")}>
      <form onSubmit={submit} className="relative mb-3">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          readOnly={addNote.isPending}
          maxLength={1000}
          placeholder={t("goals.timeline.placeholder")}
          aria-label={t("goals.timeline.label")}
          className="h-9 w-full rounded-lg border border-border bg-transparent px-3 pe-9 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50 read-only:text-muted-foreground"
        />
        {addNote.isPending && <Spinner className="absolute top-1/2 end-3 -translate-y-1/2 text-muted-foreground" />}
      </form>
      <ol className="relative space-y-3 border-s border-border ps-4">
        {logs.map((log) => {
          const Icon = ICONS[log.type];
          return (
            <li key={log.id} className="group relative">
              <span className="absolute -start-[25px] flex size-4.5 items-center justify-center rounded-full border border-border bg-card">
                <Icon className="size-2.5 text-muted-foreground" />
              </span>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium">{describe(log, goal)}</p>
                  {log.note && <p className="mt-0.5 whitespace-pre-wrap text-xs text-muted-foreground">{log.note}</p>}
                  <p className="mt-0.5 text-[10px] text-muted-foreground" title={format(new Date(log.createdAt), "PPpp")}>
                    {formatDistanceToNowStrict(new Date(log.createdAt), { addSuffix: true })}
                  </p>
                </div>
                {log.type === "note" && (deleteLog.isPending && deleteLog.variables?.logId === log.id ? (
                  <Spinner className="size-3 text-muted-foreground" />
                ) : (
                  <button
                    type="button"
                    onClick={() => deleteLog.mutate({ id: goal.id, logId: log.id })}
                    className="cursor-pointer rounded p-0.5 text-muted-foreground opacity-0 hover:text-foreground group-hover:opacity-100"
                    aria-label={t("goals.timeline.deleteNote")}
                  >
                    <X className="size-3" />
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
    </SectionCard>
  );
}
