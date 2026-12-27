import type { ElementType, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BellRing, CalendarSearch, CalendarX2, ChevronDown, ListChecks, MoonStar, RotateCcw, Sparkle, Target, Timer, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSession } from "@/lib/auth-client";
import { NeuraSignal } from "@/features/assistant/components/NeuraSignal";
import { useAskNeura } from "@/features/assistant/hooks/useAskNeura";
import { useDailyBriefing } from "@/features/assistant/hooks/useDailyBriefing";
import type { MentionRef } from "@/features/assistant/types/agent";
import { formatClock } from "@/features/events/lib/eventTime";
import type { EventOccurrence } from "@/features/events/types/event";
import type { Goal } from "@/features/goals/types/goal";
import type { Task } from "@/features/tasks/types/task";
import type { DashboardAgenda } from "@/features/dashboard/hooks/useDashboardAgenda";
import { isStillDismissed, useDashboardStore } from "@/features/dashboard/stores/dashboardStore";
import { dayFingerprint, factSummary, insights, nextStep, nextStepReason, type Insight, type NextStep } from "@/features/dashboard/utils/briefing";
import { TYPE } from "@/features/dashboard/utils/styles";

interface Props {
  agenda: DashboardAgenda;
  goals: Goal[];
  goalsReady: boolean;
  /** False for a workspace with nothing in it yet: there is nothing to brief about */
  hasContent: boolean;
  onOpenTask: (task: Task) => void;
  onOpenEvent: (occurrence: EventOccurrence) => void;
}

const taskRef = (task: Task): MentionRef => ({ id: String(task.id), title: task.title, type: "task" });

/** What to do next, and the one or two ways to start. */
function NextStepPanel({ step, now, onOpenTask, onOpenEvent }: { step: NextStep; now: Date } & Pick<Props, "onOpenTask" | "onOpenEvent">) {
  const { t } = useTranslation();
  const ask = useAskNeura();
  const title = step.kind === "event" ? step.occurrence.title : step.kind === "task" ? step.task.title : step.goal.title;

  return (
    <section aria-label={t("dashboard.briefing.next")} className="min-w-0">
      <h3 className={TYPE.label}>{t("dashboard.briefing.next")}</h3>
      <p className="mt-1 line-clamp-2 text-sm font-semibold tracking-tight text-pretty"><bdi>{title}</bdi></p>
      <p className="mt-0.5 text-xs leading-relaxed text-pretty text-muted-foreground">{nextStepReason(step, now)}</p>
      <div className="mt-2.5 flex flex-wrap gap-x-0.5 gap-y-1">
        {step.kind === "task" && (
          <>
            <Button size="sm" asChild>
              <Link to={`/focus?task=${step.task.id}`}><Timer /> {t("dashboard.briefing.startFocus")}</Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onOpenTask(step.task)}>{t("dashboard.briefing.openTask")}</Button>
            <Button size="sm" variant="ghost" onClick={() => ask(t("dashboard.ask.startTask", { title: step.task.title }), "custom", [taskRef(step.task)])}>
              {t("dashboard.briefing.howToStart")}
            </Button>
          </>
        )}
        {step.kind === "event" && <Button size="sm" onClick={() => onOpenEvent(step.occurrence)}>{t("dashboard.briefing.openEvent")}</Button>}
        {step.kind === "goal" && (
          <>
            <Button size="sm" asChild><Link to={`/goal/${step.goal.id}`}>{t("dashboard.briefing.openGoal")}</Link></Button>
            <Button size="sm" variant="ghost" onClick={() => ask(t("dashboard.ask.goal", { title: step.goal.title }), "custom", [{ id: step.goal.id, title: step.goal.title, type: "goal" }])}>
              {t("dashboard.briefing.reviewWithNeura")}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

function InsightRow({ insight, onDismiss, onOpenEvent }: { insight: Insight; onDismiss: () => void } & Pick<Props, "onOpenEvent">) {
  const { t } = useTranslation();
  const ask = useAskNeura();
  const link = "h-auto px-0 py-1 text-xs text-foreground";

  let icon: ElementType;
  let text: ReactNode;
  let action: ReactNode;
  if (insight.kind === "conflict") {
    const [a, b] = insight.events;
    icon = CalendarX2;
    text = t("dashboard.insight.conflict", { a: a.title, b: b.title });
    action = <Button variant="link" className={link} onClick={() => onOpenEvent(b)}>{t("dashboard.insight.openSecond")}</Button>;
  } else if (insight.kind === "goal") {
    icon = Target;
    text = t(insight.state === "review" ? "dashboard.insight.goalReview" : "dashboard.insight.goalBehind", { title: insight.goal.title });
    action = <Button asChild variant="link" className={link}><Link to={`/goal/${insight.goal.id}`}>{t("dashboard.briefing.openGoal")}</Link></Button>;
  } else if (insight.kind === "waiting") {
    icon = BellRing;
    text = t("dashboard.insight.waiting", { count: insight.count });
    action = <Button asChild variant="link" className={link}><Link to="/reminders">{t("dashboard.insight.openReminders")}</Link></Button>;
  } else {
    icon = CalendarSearch;
    text = t("dashboard.insight.free", { start: formatClock(insight.start), end: formatClock(insight.end) });
    action = (
      <Button variant="link" className={link} onClick={() => ask(t("assistant.quick.find_time.message"), "find_time")}>
        {t("dashboard.insight.useFree")}
      </Button>
    );
  }
  const Icon = icon;

  return (
    <li className="flex items-start gap-2.5">
      <Icon aria-hidden="true" className="mt-1.5 size-3.5 shrink-0 text-muted-foreground" />
      <p className="min-w-0 flex-1 text-xs leading-5">
        <span className="me-2 inline-block py-1 text-pretty text-muted-foreground">{text}</span>
        {action}
      </p>
      <Button variant="ghost" size="icon-sm" onClick={onDismiss} aria-label={t("dashboard.insight.dismiss")} title={t("dashboard.insight.dismiss")} className="-me-1 shrink-0 text-muted-foreground max-sm:size-9">
        <X />
      </Button>
    </li>
  );
}

/**
 * Neura's place on the dashboard: a card like the others, with its mark as the only violet. The next step and the notes come from plain
 * rules over live data (utils/briefing.ts), so they're there at once; the AI only writes the summary, which
 * is marked as such and falls back to the plain facts.
 */
export default function DailyBriefing({ agenda, goals, goalsReady, hasContent, onOpenTask, onOpenEvent }: Props) {
  const { t } = useTranslation();
  const ask = useAskNeura();
  const { data: session } = useSession();
  const { now, timeline, priorities, tasksState, eventsState } = agenda;
  const open = useDashboardStore((s) => s.briefingOpen);
  const setOpen = useDashboardStore((s) => s.setBriefingOpen);
  const dismissed = useDashboardStore((s) => s.dismissed);
  const dismiss = useDashboardStore((s) => s.dismiss);

  const userId = session?.user?.id ?? "";
  const loading = tasksState.loading || eventsState.loading;
  // half the picture would read as "nothing planned"
  const complete = !loading && !tasksState.failed && !eventsState.failed;
  const next = complete ? nextStep(timeline, priorities, goals, now) : null;
  const ai = useDailyBriefing({
    enabled: open && complete && goalsReady && hasContent,
    fingerprint: dayFingerprint(timeline, priorities),
    nextTaskId: next?.kind === "task" ? String(next.task.id) : undefined,
  });
  const notes = complete
    ? insights({ timeline, waiting: agenda.waiting, goals, next, hasTasks: priorities.length > 0, now }, (key) => isStillDismissed(dismissed[`${userId}:${key}`], now))
    : [];

  const dueToday = priorities.filter((p) => p.reason === "today").length;
  const evening = now.getHours() >= 18;
  const summary = !hasContent && complete ? t("dashboard.briefing.start") : (ai.summary ?? (complete ? factSummary({ timeline, dueToday, now }) : null));

  const status = !complete
    ? null
    : ai.isWriting
      ? t("dashboard.briefing.writing")
      : ai.summary
        ? t(ai.failed ? "dashboard.briefing.updateFailed" : ai.changed ? "dashboard.briefing.writtenChanged" : "dashboard.briefing.written", { time: formatClock(ai.writtenAt!) })
        : ai.failed
          ? t("dashboard.briefing.unavailable")
          : t("dashboard.briefing.fromData");

  return (
    <section
      aria-labelledby="briefing-title"
      className="rounded-xl border border-border bg-card"
    >
      <div className={cn("flex items-center gap-2 px-4 pt-3", !open && "pb-3")}>
        <NeuraSignal state={ai.isWriting ? "thinking" : "idle"} className="size-4.5 shrink-0" />
        <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-2.5">
          <h2 id="briefing-title" className="shrink-0 text-sm font-semibold tracking-tight">{t("dashboard.briefing.title")}</h2>
          <p aria-live="polite" className="truncate text-xs text-muted-foreground">
            {!open && next ? t("dashboard.briefing.nextInline", { title: next.kind === "event" ? next.occurrence.title : next.kind === "task" ? next.task.title : next.goal.title }) : status}
          </p>
        </div>
        {open && complete && hasContent && (
          <Button variant="ghost" size="icon-sm" disabled={ai.isWriting} onClick={ai.refresh} aria-label={t("dashboard.briefing.refresh")} title={t("dashboard.briefing.refresh")} className="text-muted-foreground max-sm:size-9">
            <RotateCcw />
          </Button>
        )}
        <Button variant="ghost" size="icon-sm" aria-expanded={open} aria-controls="briefing-body" onClick={() => setOpen(!open)} aria-label={open ? t("dashboard.briefing.collapse") : t("dashboard.briefing.expand")} className="-ms-1 text-muted-foreground max-sm:size-9">
          <ChevronDown className={cn("transition-transform motion-reduce:transition-none", open && "rotate-180")} />
        </Button>
      </div>

      {open && (
        <div id="briefing-body" className="px-4 pt-2 pb-2.5">
          <div className="grid gap-x-6 gap-y-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,17rem)] lg:grid-rows-[auto_1fr] lg:gap-y-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]">
            <div className="min-w-0">
              {/* two lines are kept free, so the AI's words don't push the page around */}
              <div className="min-h-11">
                {summary ? (
                  <p dir="auto" className="max-w-[68ch] text-sm leading-relaxed text-pretty">{summary}</p>
                ) : loading ? (
                  <div aria-hidden="true" className="space-y-2.5 py-1.5">
                    <div className="h-3.5 w-11/12 max-w-lg animate-pulse rounded bg-foreground/8 motion-reduce:animate-none" />
                    <div className="h-3.5 w-3/5 max-w-sm animate-pulse rounded bg-foreground/8 motion-reduce:animate-none" />
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed">{t("dashboard.briefing.incomplete")}</p>
                )}
              </div>
            </div>

            {loading ? (
              <div aria-hidden="true" className="space-y-2.5 border-border/70 lg:row-span-2 lg:border-s lg:ps-6">
                <div className="h-3 w-16 animate-pulse rounded bg-foreground/8 motion-reduce:animate-none" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-foreground/8 motion-reduce:animate-none" />
                <div className="h-7 w-28 animate-pulse rounded-full bg-foreground/8 motion-reduce:animate-none" />
              </div>
            ) : (
              next && (
                <div className="border-border/70 max-lg:border-t max-lg:pt-3 lg:row-span-2 lg:border-s lg:ps-6">
                  <NextStepPanel step={next} now={now} onOpenTask={onOpenTask} onOpenEvent={onOpenEvent} />
                </div>
              )
            )}
            {notes.length > 0 && (
              <ul aria-label={t("dashboard.insight.label")} className="min-w-0 space-y-0.5 lg:col-start-1">
                {notes.map((insight) => (
                  <InsightRow key={insight.key} insight={insight} onDismiss={() => dismiss(userId, insight.key)} onOpenEvent={onOpenEvent} />
                ))}
              </ul>
            )}
          </div>

          <div className="-mx-4 mt-3 flex flex-wrap gap-x-1 gap-y-0.5 border-t border-border/70 px-2 pt-2 [&>*]:text-muted-foreground [&>*:hover]:text-foreground">
            {!hasContent ? null : evening ? (
              <Button size="sm" variant="ghost" onClick={() => ask(t("assistant.quick.wrap_up.message"), "wrap_up")}>
                <MoonStar /> {t("assistant.quick.wrap_up.label")}
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => ask(t("assistant.quick.plan_day.message"), "plan_day")}>
                <Sparkle /> {t("assistant.quick.plan_day.label")}
              </Button>
            )}
            {priorities.length > 1 && (
              <Button size="sm" variant="ghost" onClick={() => ask(t("dashboard.ask.priorities"))}>
                <ListChecks /> {t("dashboard.briefing.reviewPriorities")}
              </Button>
            )}
            {/* the free-time note offers the same thing */}
            {priorities.length > 0 && now.getHours() < 21 && !notes.some((n) => n.kind === "free") && (
              <Button size="sm" variant="ghost" onClick={() => ask(t("assistant.quick.find_time.message"), "find_time")}>
                <CalendarSearch /> {t("assistant.quick.find_time.label")}
              </Button>
            )}
            <Button size="sm" variant="ghost" asChild className="sm:ms-auto">
              <Link to="/assistant">{t("dashboard.briefing.ask")} <ArrowRight /></Link>
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
