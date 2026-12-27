import type { ElementType } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarCheck,
  CircleSlash,
  Flame,
  Pencil,
  PlusCircle,
  Trash2,
  Undo2,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import type { ToolAction } from "@/features/assistant/types/agent";
import { TOOL_ACTIONS } from "@/features/assistant/lib/toolActions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAssistantStore } from "@/features/assistant/stores/assistantStore";
import i18n from "@/i18n/i18n";

interface ActionBadgeProps {
  action: ToolAction;
  /** Shown for changes that can be taken back */
  onUndo?: () => void;
  undoDisabled?: boolean;
}

type Tone = "create" | "update" | "delete" | "error";

const TONE_STYLES: Record<Tone, string> = {
  create: "text-success",
  update: "text-muted-foreground",
  delete: "text-destructive",
  error: "text-warning",
};

interface BadgeView {
  tone: Tone;
  icon: ElementType;
  verb: string;
  title?: string;
  meta?: string;
  to?: string;
  /** Tasks open in place instead */
  taskId?: string;
}

function describe(action: ToolAction): BadgeView | null {
  const { name, result } = action;
  if (!result) return null;

  if (result.error) {
    return { tone: "error", icon: AlertCircle, verb: i18n.t("assistant.badge.couldntApply"), meta: result.error };
  }

  const info = TOOL_ACTIONS[name];
  const verb = info?.verb ?? i18n.t("assistant.badge.updated");

  if (name === "log_habit_completion") {
    if (!result.habit) return null;
    const day = result.date ? format(parseISO(result.date), "MMM d") : undefined;
    return result.completed === false
      ? { tone: "update", icon: CircleSlash, verb: i18n.t("assistant.badge.unchecked"), title: result.habit, meta: day }
      : { tone: "create", icon: Flame, verb: i18n.t("assistant.badge.done"), title: result.habit, meta: day };
  }

  if (result.deleted) {
    return { tone: "delete", icon: Trash2, verb, title: result.deleted.title };
  }

  const item = result.created ?? result.updated;
  if (!item) return null;

  const isHabit = name.endsWith("_habit");
  const meta = item.meta ?? (item.durationDays ? `${item.durationDays} days` : item.priority);

  return {
    tone: result.created ? "create" : "update",
    icon: result.created ? (isHabit ? CalendarCheck : PlusCircle) : Pencil,
    verb,
    title: item.title,
    meta,
    to: info?.path?.(item.id ?? ""),
    taskId: /^(create|update)_task$/.test(name) ? item.id : undefined,
  };
}

export function ActionBadge({ action, onUndo, undoDisabled }: ActionBadgeProps) {
  const openTask = useAssistantStore((s) => s.openTask);
  const { pathname } = useLocation();
  const view = describe(action);
  if (!view) return null;
  const { tone, icon: Icon, verb, title, meta } = view;
  // the task dialog is mounted on the assistant page; elsewhere the badge links to the list
  const taskId = !action.undone && pathname === "/assistant" ? view.taskId : undefined;
  const to = action.undone ? undefined : view.to;

  const className = cn(
    "group/badge inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full bg-muted/70 px-3 py-1.5 text-xs",
    (to || taskId) && "cursor-pointer transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/35",
  );
  const content = (
    <>
      <Icon className={cn("h-3.5 w-3.5 shrink-0", action.undone ? "text-muted-foreground" : TONE_STYLES[tone])} />
      <span className="shrink-0 text-muted-foreground">{action.undone ? i18n.t("assistant.undone") : verb}</span>
      {title && (
        <span dir="auto" className={cn("truncate font-medium", (tone === "delete" || action.undone) && "text-muted-foreground line-through")}>
          {title}
        </span>
      )}
      {meta && <span className={cn("truncate text-muted-foreground", title && "shrink-0")}>· {meta}</span>}
      {(to || taskId) && (
        <ArrowUpRight className="h-3 w-3 shrink-0 text-muted-foreground transition-transform group-hover/badge:-translate-y-px group-hover/badge:translate-x-px" />
      )}
    </>
  );

  return (
    <div className="flex max-w-full items-center gap-1 animate-in fade-in duration-300">
      {taskId ? (
        <button type="button" onClick={() => openTask(taskId)} className={className}>{content}</button>
      ) : to ? (
        <Link to={to} className={className}>{content}</Link>
      ) : (
        <div className={className}>{content}</div>
      )}
      {onUndo && !!action.undo && !action.undone && (
        <Button type="button" variant="ghost" size="xs" disabled={undoDisabled} onClick={onUndo} className="shrink-0 text-muted-foreground">
          <Undo2 /> {i18n.t("assistant.undo")}
        </Button>
      )}
    </div>
  );
}
