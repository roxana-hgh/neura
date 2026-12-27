import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, Check, ChevronDown } from "lucide-react";
import { NeuraSignal } from "@/features/assistant/components/NeuraSignal";
import { SIGNAL_OF } from "@/features/assistant/lib/signal";
import { statusText, stepLabel } from "@/features/assistant/lib/activitySteps";
import type { Activity, RunPhase } from "@/features/assistant/types/agent";
import { cn } from "@/lib/utils";

function Steps({ activities, className }: { activities: Activity[]; className?: string }) {
  return (
    <ol className={cn("space-y-1.5 border-s border-border ps-3", className)}>
      {activities.map((a) => (
        <li key={a.id} className="flex items-center gap-2 text-[13px] text-muted-foreground">
          {a.status === "failed" ? <AlertCircle className="size-3.5 shrink-0 text-warning" /> : <Check className="size-3.5 shrink-0" />}
          <span>{stepLabel(a)}</span>
          {!!a.count && <span className="text-xs tabular-nums opacity-70">{a.count}</span>}
        </li>
      ))}
    </ol>
  );
}

/** A running request: the finished steps, then the one going on now. All of them come from the server. */
export function LiveActivity({ phase, activities, stopping }: { phase: RunPhase; activities: Activity[]; stopping?: boolean }) {
  const { t } = useTranslation();
  const finished = activities.filter((a) => a.status !== "active");
  return (
    <div className="flex gap-2 animate-in fade-in duration-300 sm:gap-3">
      <NeuraSignal state={SIGNAL_OF[phase]} className="mt-1 size-5 sm:mt-0.5 sm:size-6" />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-[15px] leading-7">
          <span className="text-shimmer">{stopping ? t("assistant.status.stopping") : statusText(phase, activities)}</span>
        </p>
        {finished.length > 0 && <Steps activities={finished} />}
      </div>
    </div>
  );
}

/** What was done for an answer, folded into one line until the user wants to see it. */
export function ActivitySummary({ activities }: { activities: Activity[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (!activities.length) return null;
  const last = stepLabel(activities[activities.length - 1]);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="-ms-1 inline-flex min-h-7 max-w-full cursor-pointer items-center gap-1.5 rounded-md px-1 text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/35"
      >
        <span className="truncate">{activities.length === 1 ? last : t("assistant.steps.summary", { count: activities.length })}</span>
        <ChevronDown className={cn("size-3.5 shrink-0 transition-transform motion-reduce:transition-none", open && "rotate-180")} />
      </button>
      {open && <Steps activities={activities} className="mt-1.5" />}
    </div>
  );
}
