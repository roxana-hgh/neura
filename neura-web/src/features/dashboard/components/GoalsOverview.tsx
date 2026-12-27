import { Link } from "react-router-dom";
import { Plus, Target } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NeuraSignal } from "@/features/assistant/components/NeuraSignal";
import { useAskNeura } from "@/features/assistant/hooks/useAskNeura";
import IntentionsCard from "@/features/dashboard/components/IntentionsCard";
import LoadError from "@/features/dashboard/components/LoadError";
import QuietSection from "@/features/dashboard/components/QuietSection";
import RowSkeleton from "@/features/dashboard/components/RowSkeleton";
import type { LoadState } from "@/features/dashboard/hooks/useDashboardAgenda";
import { PRESSABLE } from "@/features/dashboard/utils/styles";
import { GoalProgressBar } from "@/features/goals/components/GoalProgressBar";
import { timeLeftLabel } from "@/features/goals/lib/goalPeriod";
import type { Goal } from "@/features/goals/types/goal";
import { NEEDS_REVIEW_BADGE, PACE_STYLES, progressValueLabel } from "@/features/goals/utils/goalStyles";

const MAX_ROWS = 3;

/** Whether the long-term goals are moving: at most three, the ones needing a look or ending first. */
export default function GoalsOverview({ goals, state, className }: { goals: Goal[]; state: LoadState; className?: string }) {
  const { t } = useTranslation();
  const ask = useAskNeura();
  const active = goals.filter((g) => g.status === "active");
  const shown = [...active]
    .sort((a, b) => Number(b.needsReview) - Number(a.needsReview) || a.endDate.localeCompare(b.endDate))
    .slice(0, MAX_ROWS);

  return (
    <QuietSection id="goals" icon={<Target className="size-4 text-muted-foreground" />} title={t("dashboard.goals.title")} viewAllTo="/goals" className={className}>
      {state.loading ? (
        <div className="px-2"><RowSkeleton rows={2} /></div>
      ) : state.failed ? (
        <div className="px-2"><LoadError onRetry={state.retry} /></div>
      ) : !shown.length ? (
        <div className="flex flex-wrap items-center gap-3 px-2 py-1">
          <p className="min-w-0 flex-1 basis-52 text-sm text-muted-foreground">{t("dashboard.goals.empty")}</p>
          <Button size="sm" variant="outline" asChild><Link to="/goals"><Plus /> {t("dashboard.goals.newGoal")}</Link></Button>
        </div>
      ) : (
        <>
          <ul>
            {shown.map((g) => (
              <li key={g.id}>
                <Link to={`/goal/${g.id}`} className={cn("block space-y-1.5 rounded-lg px-2 py-2", PRESSABLE)}>
                  <span className="flex items-baseline gap-3 text-sm">
                    <span className="min-w-0 flex-1 truncate font-medium"><bdi>{g.title}</bdi></span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{progressValueLabel(g)}</span>
                  </span>
                  <GoalProgressBar progress={g.progress} color={g.color} className="h-1" />
                  <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                    {g.needsReview ? (
                      <span className={cn("rounded-full px-1.5 py-px font-medium", NEEDS_REVIEW_BADGE)}>{t("dashboard.goals.needsReview")}</span>
                    ) : (
                      g.pace && <span className={cn("font-medium", PACE_STYLES[g.pace].text)}>{PACE_STYLES[g.pace].label}</span>
                    )}
                    <span>{timeLeftLabel(g.startDate, g.endDate)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Button variant="ghost" size="sm" onClick={() => ask(t("assistant.quick.goal_coach.message"), "goal_coach")} className="mt-1">
            <NeuraSignal className="size-4" /> {t("dashboard.goals.review")}
          </Button>
        </>
      )}
      <IntentionsCard className="mt-3 px-2" />
    </QuietSection>
  );
}
