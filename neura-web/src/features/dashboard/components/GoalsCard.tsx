import { Link } from "react-router-dom";
import { Plus, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/shared/EmptyState";
import SectionCard from "@/components/shared/SectionCard";
import { useGoals } from "@/features/goals/hooks/useGoals";
import { GoalProgressBar } from "@/features/goals/components/GoalProgressBar";
import { timeLeftLabel } from "@/features/goals/lib/goalPeriod";
import { goalColor, NEEDS_REVIEW_BADGE, PACE_STYLES, progressValueLabel } from "@/features/goals/utils/goalStyles";
import { cn } from "@/lib/utils";
import { PRESSABLE } from "@/features/dashboard/utils/styles";
import { useTranslation } from "react-i18next";

const MAX_ROWS = 4;

export default function GoalsCard({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { data: goals = [], isPending } = useGoals(false);
  // review first, then the ones ending soonest
  const active = goals
    .filter((g) => g.status === "active")
    .sort((a, b) => Number(b.needsReview) - Number(a.needsReview) || a.endDate.localeCompare(b.endDate))
    .slice(0, MAX_ROWS);

  return (
    <SectionCard icon={<Target className="size-4 text-muted-foreground" />} title={t("dashboard.goals.title")} viewAllTo="/goals" className={cn("h-full", className)}>
      {isPending ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-10 animate-pulse rounded bg-muted/60" />)}</div>
      ) : active.length === 0 ? (
        <EmptyState
          compact
          icon={Target}
          title={t("dashboard.goals.empty")}
          description={t("dashboard.goals.emptyHint")}
          action={<Button size="sm" variant="outline" asChild><Link to="/goals"><Plus /> {t("dashboard.goals.newGoal")}</Link></Button>}
        />
      ) : (
        <div className="space-y-1">
          {active.map((g) => (
            <Link key={g.id} to={`/goal/${g.id}`} className={cn("block space-y-1 rounded-lg px-2 py-1.5", PRESSABLE)}>
              <div className="flex items-center gap-2 text-[13px]">
                <span className={cn("size-1.5 shrink-0 rounded-full", goalColor(g.color).dot)} />
                <span className="min-w-0 flex-1 truncate font-medium">{g.title}</span>
                <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">{progressValueLabel(g)}</span>
              </div>
              <GoalProgressBar progress={g.progress} expected={g.expectedProgress} color={g.color} />
              <p className="flex flex-wrap gap-x-2 text-[11px] text-muted-foreground">
                {g.needsReview ? (
                  <span className={cn("rounded-full px-1.5 py-px font-medium", NEEDS_REVIEW_BADGE)}>{t("dashboard.goals.needsReview")}</span>
                ) : (
                  <>
                    {g.pace && <span className={cn("font-medium", PACE_STYLES[g.pace].text)}>{PACE_STYLES[g.pace].label}</span>}
                    <span>{timeLeftLabel(g.startDate, g.endDate)}</span>
                  </>
                )}
              </p>
            </Link>
          ))}
        </div>
      )}
    </SectionCard>
  );
}
