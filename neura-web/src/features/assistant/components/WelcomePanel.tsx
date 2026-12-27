import type { ElementType } from "react";
import { useTranslation } from "react-i18next";
import { CalendarCheck, CircleCheckBig, Search, Target } from "lucide-react";
import { NeuraSignal } from "@/features/assistant/components/NeuraSignal";
import type { AssistantMode } from "@/features/assistant/lib/modes";

interface WelcomePanelProps {
  onAsk: (text: string, mode?: AssistantMode) => void;
  /** Starts a draft the user finishes */
  onCompose: (draft: string) => void;
  disabled?: boolean;
}

/** An empty conversation: four ways in, each a real request. */
export function WelcomePanel({ onAsk, onCompose, disabled }: WelcomePanelProps) {
  const { t } = useTranslation();
  const suggestions: { key: "plan" | "tasks" | "knowledge" | "goals"; icon: ElementType; run: () => void }[] = [
    { key: "plan", icon: CalendarCheck, run: () => onAsk(t("assistant.quick.plan_day.message"), "plan_day") },
    { key: "tasks", icon: CircleCheckBig, run: () => onAsk(t("assistant.empty.tasks.message")) },
    { key: "knowledge", icon: Search, run: () => onCompose(t("assistant.empty.knowledge.draft")) },
    { key: "goals", icon: Target, run: () => onAsk(t("assistant.quick.goal_coach.message"), "goal_coach") },
  ];
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-8 py-6 text-center">
      <div className="flex flex-col items-center gap-4">
        <NeuraSignal className="size-14" />
        <div className="space-y-2">
          <h2 className="text-2xl font-medium tracking-tight text-balance md:text-3xl">{t("assistant.empty.title")}</h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-pretty text-muted-foreground">{t("assistant.empty.intro")}</p>
        </div>
      </div>
      <div className="grid w-full max-w-2xl gap-1.5 text-start sm:grid-cols-2">
        {suggestions.map(({ key, icon: Icon, run }) => (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={run}
            className="flex cursor-pointer items-start gap-3 rounded-xl px-3.5 py-3 text-start transition-colors outline-none hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/35 disabled:pointer-events-none disabled:opacity-50"
          >
            <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span>
              <span className="block text-sm font-medium">{t(`assistant.empty.${key}.label`)}</span>
              <span className="mt-0.5 block text-[13px] text-pretty text-muted-foreground">{t(`assistant.empty.${key}.hint`)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
