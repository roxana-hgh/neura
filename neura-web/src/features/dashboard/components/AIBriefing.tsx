import { useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { RotateCcw, Sparkles } from "lucide-react";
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
      description={saved && !plan.isPending ? t("dashboard.briefing.updatedAt", { time: formatClock(new Date(saved.at)) }) : undefined}
      action={
        saved && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={t("dashboard.briefing.refresh")}
            title={t("dashboard.briefing.refresh")}
            disabled={plan.isPending}
            onClick={run}
            className="text-muted-foreground"
          >
            <RotateCcw className={cn(plan.isPending && "animate-spin motion-reduce:animate-none")} />
          </Button>
        )
      }
      className={cn("relative overflow-hidden", className)}
      contentClassName="flex flex-col gap-3"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b from-primary/5 to-transparent" />

      {plan.isPending ? (
        <div className="space-y-2 py-1" aria-live="polite">
          <div className="h-3 w-11/12 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-3 w-3/5 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        </div>
      ) : saved ? (
        <div className="no-scrollbar relative max-h-72 overflow-y-auto text-foreground">
          <MarkdownMessage content={saved.text} />
        </div>
      ) : (
        <p className="relative text-sm text-muted-foreground">{t("dashboard.briefing.intro")}</p>
      )}

      {plan.isError && <p className="relative text-sm text-destructive">{t("dashboard.briefing.error")}</p>}

      <div className="relative mt-auto flex flex-wrap gap-2">
        {!saved && (
          <Button size="sm" disabled={plan.isPending} onClick={run}>
            <Sparkles />
            {plan.isPending
              ? t("dashboard.briefing.thinking")
              : plan.isError
                ? t("dashboard.briefing.tryAgain")
                : t("dashboard.briefing.brief")}
          </Button>
        )}
        <Button asChild size="sm" variant="outline">
          <Link to="/assistant">{t("dashboard.briefing.openAssistant")}</Link>
        </Button>
      </div>
    </SectionCard>
  );
}
