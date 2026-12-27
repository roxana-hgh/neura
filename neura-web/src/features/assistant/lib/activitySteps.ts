import i18n from "@/i18n/i18n";
import { TOOL_ACTIONS } from "@/features/assistant/lib/toolActions";
import type { Activity, AgentState } from "@/features/assistant/types/agent";

type Step =
  | "workspace" | "tasks" | "calendar" | "reminders" | "goals" | "habits" | "notes" | "ideas"
  | "shopping" | "search" | "insights" | "prepare" | "revise" | "change" | "other";

const STEP_OF: Record<string, Step> = {
  read_workspace: "workspace",
  list_tasks: "tasks", get_task: "tasks", list_task_lists: "tasks",
  list_events: "calendar",
  list_reminders: "reminders",
  list_goals: "goals", get_goal: "goals",
  list_habits: "habits",
  list_notes: "notes", get_note: "notes",
  list_brainstorms: "ideas",
  list_shopping: "shopping",
  search_everything: "search",
  get_insights: "insights",
  propose_changes: "prepare",
  revise_draft: "revise",
};

/** A server step in plain words: "Checking your tasks" while it runs, "Checked your tasks" after. */
export function stepLabel({ key, status }: Activity) {
  const step = STEP_OF[key] ?? (key in TOOL_ACTIONS ? "change" : "other");
  return i18n.t(`assistant.steps.${step}.${status}`);
}

/** The line under Neura's name. While a request runs it is the step that is really running. */
export function statusText(state: AgentState, activities: Activity[] = []) {
  const current = activities.filter((a) => a.status === "active").at(-1);
  return current ? stepLabel(current) : i18n.t(`assistant.status.${state}`);
}
