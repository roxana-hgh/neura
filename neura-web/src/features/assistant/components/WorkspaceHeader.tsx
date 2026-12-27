import { useTranslation } from "react-i18next";
import { History, PanelRight, SquarePen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NeuraSignal } from "@/features/assistant/components/NeuraSignal";
import type { SignalState } from "@/features/assistant/lib/signal";

interface WorkspaceHeaderProps {
  title: string;
  signal: SignalState;
  status: string;
  contextOpen: boolean;
  canStartNew: boolean;
  onNew: () => void;
  onHistory: () => void;
  onToggleContext: () => void;
}

/** Who you're talking to, what about, and what Neura is doing right now. */
export function WorkspaceHeader({ title, signal, status, contextOpen, canStartNew, onNew, onHistory, onToggleContext }: WorkspaceHeaderProps) {
  const { t } = useTranslation();
  const contextLabel = t(contextOpen ? "assistant.context.hide" : "assistant.context.show");
  const button = "text-muted-foreground max-md:size-9";
  return (
    <header className="flex items-center gap-3 border-b border-border/70 px-1 pb-3 sm:px-2">
      <NeuraSignal state={signal} className="size-7" />
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-sm font-semibold"><span dir="auto">{title}</span></h1>
        <p aria-live="polite" className="truncate text-xs text-muted-foreground">{status}</p>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        <Button type="button" variant="ghost" size="icon" disabled={!canStartNew} aria-label={t("assistant.page.newChat")} title={t("assistant.page.newChat")} onClick={onNew} className={button}>
          <SquarePen />
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label={t("assistant.history.open")} title={t("assistant.history.open")} onClick={onHistory} className={button}>
          <History />
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label={contextLabel} title={contextLabel} onClick={onToggleContext} className={cn(button, contextOpen && "xl:bg-accent/70 xl:text-foreground")}>
          <PanelRight className="rtl:-scale-x-100" />
        </Button>
      </div>
    </header>
  );
}
