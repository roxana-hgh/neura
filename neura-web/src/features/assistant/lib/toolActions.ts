import i18n from "@/i18n/i18n";
/** For each data-changing tool: the badge label, what to refresh, and where the item lives. */
interface ToolActionInfo {
  verb: string;
  queries: string[];
  path?: (id: string) => string;
}

const TASKS = ["tasks", "goals"];
const REMINDERS = ["reminders", "goals", "notifications"];
const taskPath = () => "/tasks";
const goalPath = (id: string) => `/goal/${id}`;
const notePath = (id: string) => `/note/${id}`;

export const TOOL_ACTIONS: Record<string, ToolActionInfo> = {
  create_task: { get verb() { return i18n.t("assistant.tools.create_task"); }, queries: TASKS, path: taskPath },
  update_task: { get verb() { return i18n.t("assistant.tools.update_task"); }, queries: TASKS, path: taskPath },
  delete_task: { get verb() { return i18n.t("assistant.tools.delete_task"); }, queries: TASKS },
  add_subtasks: { get verb() { return i18n.t("assistant.tools.add_subtasks"); }, queries: TASKS, path: taskPath },
  update_subtask: { get verb() { return i18n.t("assistant.tools.update_subtask"); }, queries: TASKS, path: taskPath },
  bulk_update_tasks: { get verb() { return i18n.t("assistant.tools.bulk_update_tasks"); }, queries: TASKS, path: taskPath },
  create_task_list: { get verb() { return i18n.t("assistant.tools.create_task_list"); }, queries: ["task-lists"], path: (id) => `/list/${id}` },

  create_habit: { get verb() { return i18n.t("assistant.tools.create_habit"); }, queries: ["habits"], path: () => "/habits" },
  update_habit: { get verb() { return i18n.t("assistant.tools.update_habit"); }, queries: ["habits"], path: () => "/habits" },
  delete_habit: { get verb() { return i18n.t("assistant.tools.delete_habit"); }, queries: ["habits"] },
  log_habit_completion: { get verb() { return i18n.t("assistant.tools.log_habit_completion"); }, queries: ["habits"] },

  create_goal: { get verb() { return i18n.t("assistant.tools.create_goal"); }, queries: ["goals", "reminders"], path: goalPath },
  update_goal: { get verb() { return i18n.t("assistant.tools.update_goal"); }, queries: ["goals", "reminders"], path: goalPath },
  log_goal_progress: { get verb() { return i18n.t("assistant.tools.log_goal_progress"); }, queries: ["goals"], path: goalPath },
  add_goal_note: { get verb() { return i18n.t("assistant.tools.add_goal_note"); }, queries: ["goals"], path: goalPath },
  set_goal_status: { get verb() { return i18n.t("assistant.tools.set_goal_status"); }, queries: ["goals", "reminders"], path: goalPath },
  add_goal_tasks: { get verb() { return i18n.t("assistant.tools.add_goal_tasks"); }, queries: TASKS, path: goalPath },
  link_to_goal: { get verb() { return i18n.t("assistant.tools.link_to_goal"); }, queries: [...TASKS, "notes"], path: goalPath },
  delete_goal: { get verb() { return i18n.t("assistant.tools.delete_goal"); }, queries: [...TASKS, "reminders"] },

  create_reminder: { get verb() { return i18n.t("assistant.tools.create_reminder"); }, queries: REMINDERS, path: () => "/reminders" },
  update_reminder: { get verb() { return i18n.t("assistant.tools.update_reminder"); }, queries: REMINDERS, path: () => "/reminders" },
  reminder_action: { get verb() { return i18n.t("assistant.tools.reminder_action"); }, queries: REMINDERS, path: () => "/reminders" },
  delete_reminder: { get verb() { return i18n.t("assistant.tools.delete_reminder"); }, queries: REMINDERS },

  create_event: { get verb() { return i18n.t("assistant.tools.create_event"); }, queries: ["events"], path: () => "/events" },
  update_event: { get verb() { return i18n.t("assistant.tools.update_event"); }, queries: ["events"], path: () => "/events" },
  delete_event: { get verb() { return i18n.t("assistant.tools.delete_event"); }, queries: ["events"] },

  add_brainstorm: { get verb() { return i18n.t("assistant.tools.add_brainstorm"); }, queries: ["brainstorms"], path: () => "/brainstorms" },
  update_brainstorm: { get verb() { return i18n.t("assistant.tools.update_brainstorm"); }, queries: ["brainstorms"], path: () => "/brainstorms" },
  sort_brainstorm: { get verb() { return i18n.t("assistant.tools.sort_brainstorm"); }, queries: ["brainstorms", "tasks", ...REMINDERS], path: () => "/brainstorms" },
  delete_brainstorm: { get verb() { return i18n.t("assistant.tools.delete_brainstorm"); }, queries: ["brainstorms"] },

  add_shopping_items: { get verb() { return i18n.t("assistant.tools.add_shopping_items"); }, queries: ["shopping"], path: (id) => `/shopping/${id}` },
  update_shopping_item: { get verb() { return i18n.t("assistant.tools.update_shopping_item"); }, queries: ["shopping"], path: (id) => `/shopping/${id}` },
  delete_shopping_item: { get verb() { return i18n.t("assistant.tools.delete_shopping_item"); }, queries: ["shopping"] },

  create_note: { get verb() { return i18n.t("assistant.tools.create_note"); }, queries: ["notes"], path: notePath },
  update_note: { get verb() { return i18n.t("assistant.tools.update_note"); }, queries: ["notes"], path: notePath },
  delete_note: { get verb() { return i18n.t("assistant.tools.delete_note"); }, queries: ["notes"] },

  log_focus_session: { get verb() { return i18n.t("assistant.tools.log_focus_session"); }, queries: ["focus-sessions"], path: () => "/focus" },
};
