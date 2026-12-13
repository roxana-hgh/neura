import { useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { ArrowUpRight, RotateCcw, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import SectionCard from "@/components/shared/SectionCard";
import { useDailyPlan } from "@/features/assistant/hooks/useDailyPlan";
import { MarkdownMessage } from "@/features/assistant/components/MarkdownMessage";
import { formatClock } from "@/features/events/lib/eventTime";

const STORAGE_KEY = "neura-dashboard-briefing";

interface Saved {
  day: string;
  at: number;
  text: string;
}

// today's last briefing survives leaving the page (per tab, not per account)
function readSaved(): Saved | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null") as Saved | null;
    return saved?.day === format(new Date(), "yyyy-MM-dd") ? saved : null;
  } catch {
    return null;
  }
}

function writeSaved(text: string) {
  const saved: Saved = { day: format(new Date(), "yyyy-MM-dd"), at: Date.now(), text };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // storage blocked: the briefing just won't survive a reload
  }
  return saved;
}

/** On-demand AI read of the day. Never runs by itself: the user presses "Brief me". */
export default function AIBriefing({ className }: { className?: string }) {
  const { t } = useTranslation();
  const plan = useDailyPlan();
  const [saved, setSaved] = useState<Saved | null>(readSaved);

  const run = () => plan.mutate(undefined, { onSuccess: (text) => setSaved(writeSaved(text)) });

  return (
    <SectionCard
      icon={<Sparkles className="size-4 text-primary" />}
      title={t("dashboard.briefing.title")}
      description={
        saved && !plan.isPending
          ? t("dashboard.briefing.updatedAt", { time: formatClock(new Date(saved.at)) })
          : t("dashboard.briefing.description")
      }
      action={
        <>
          {saved && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("dashboard.briefing.refresh")}
              title={t("dashboard.briefing.refresh")}
              disabled={plan.isPending}
              onClick={run}
              className="text-muted-foreground"
            >
              <RotateCcw className={cn(plan.isPending && "animate-spin motion-reduce:animate-none")} />
            </Button>
          )}
          <Button
            asChild
            size="icon-sm"
            variant="ghost"
            className="text-muted-foreground"
            aria-label={t("dashboard.briefing.openAssistant")}
            title={t("dashboard.briefing.openAssistant")}
          >
            <Link to="/assistant"><ArrowUpRight /></Link>
          </Button>
        </>
      }
      className={cn("h-full", className)}
      contentClassName="flex flex-col gap-3"
    >
      {plan.isPending ? (
        <div className="space-y-2.5 py-1" aria-live="polite">
          <div className="h-3 w-11/12 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-3 w-3/5 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        </div>
      ) : saved ? (
        <div className="no-scrollbar max-h-80 overflow-y-auto text-foreground">
          <MarkdownMessage content={saved.text} />
        </div>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-muted-foreground">{t("dashboard.briefing.intro")}</p>
          <div className="mt-auto pt-1">
            <Button size="sm" variant="outline" disabled={plan.isPending} onClick={run}>
              <Sparkles />
              {plan.isError ? t("dashboard.briefing.tryAgain") : t("dashboard.briefing.brief")}
            </Button>
          </div>
        </>
      )}

      {plan.isError && <p className="text-xs font-medium text-destructive">{t("dashboard.briefing.error")}</p>}
    </SectionCard>
  );
}
