import { format, isThisYear } from "date-fns";
import {
  Bell, Brain, CalendarDays, CheckSquare, Flag, FolderOpen, LayoutDashboard, Lightbulb,
  ListTodo, NotebookPen, Repeat, ShoppingBasket, Sparkles, Timer, type LucideIcon,
} from "lucide-react";
import type { SearchItem, SearchResponse, SearchType } from "@/features/search/types/search";
import i18n from "@/i18n/i18n";

interface GroupConfig {
  label: string;
  icon: LucideIcon;
  /** Icon tile colors; soft in both themes. */
  tone: string;
}

/** Display order of the groups and the filter chips. */
export const SEARCH_GROUPS: Record<SearchType, GroupConfig> = {
  tasks: { get label() { return i18n.t("search.groups.tasks"); }, icon: CheckSquare, tone: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  goals: { get label() { return i18n.t("search.groups.goals"); }, icon: Flag, tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  notes: { get label() { return i18n.t("search.groups.notes"); }, icon: NotebookPen, tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  reminders: { get label() { return i18n.t("search.groups.reminders"); }, icon: Bell, tone: "bg-rose-500/10 text-rose-600 dark:text-rose-400" },
  habits: { get label() { return i18n.t("search.groups.habits"); }, icon: Repeat, tone: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
  brainstorms: { get label() { return i18n.t("search.groups.brainstorms"); }, icon: Lightbulb, tone: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400" },
  lists: { get label() { return i18n.t("search.groups.lists"); }, icon: FolderOpen, tone: "bg-slate-500/10 text-slate-600 dark:text-slate-400" },
  shopping: { get label() { return i18n.t("search.groups.shopping"); }, icon: ShoppingBasket, tone: "bg-teal-500/10 text-teal-600 dark:text-teal-400" },
};

export const SEARCH_TYPE_ORDER = Object.keys(SEARCH_GROUPS) as SearchType[];

/** Shown before anything is typed. */
export const QUICK_LINKS: { label: string; href: string; icon: LucideIcon }[] = [
  { get label() { return i18n.t("search.links.dashboard"); }, href: "/", icon: LayoutDashboard },
  { get label() { return i18n.t("search.links.tasks"); }, href: "/tasks", icon: ListTodo },
  { get label() { return i18n.t("search.links.calendar"); }, href: "/calendar", icon: CalendarDays },
  { get label() { return i18n.t("search.links.notes"); }, href: "/notes", icon: NotebookPen },
  { get label() { return i18n.t("search.links.goals"); }, href: "/goals", icon: Flag },
  { get label() { return i18n.t("search.links.habits"); }, href: "/habits", icon: Repeat },
  { get label() { return i18n.t("search.links.reminders"); }, href: "/reminders", icon: Bell },
  { get label() { return i18n.t("search.links.brainstorms"); }, href: "/brainstorms", icon: Brain },
  { get label() { return i18n.t("search.links.shopping"); }, href: "/shopping", icon: ShoppingBasket },
  { get label() { return i18n.t("search.links.focus"); }, href: "/focus", icon: Timer },
  { get label() { return i18n.t("search.links.assistant"); }, href: "/assistant", icon: Sparkles },
];

const shortDate = (iso: string) => format(new Date(iso), isThisYear(new Date(iso)) ? "MMM d" : "MMM d, yyyy");
const shortDateTime = (iso: string) => `${shortDate(iso)} · ${format(new Date(iso), "HH:mm")}`;

const GOAL_STATUS: Record<SearchResponse["goals"][number]["status"], string> = {
  get active() { return i18n.t("goals.status.active"); },
  get paused() { return i18n.t("goals.status.paused"); },
  get completed() { return i18n.t("goals.status.completed"); },
  get cancelled() { return i18n.t("goals.status.cancelled"); },
};

/** Flattens the response into rows, grouped in SEARCH_TYPE_ORDER. */
export function toSearchItems(data: SearchResponse): Record<SearchType, SearchItem[]> {
  return {
    tasks: data.tasks.map((t) => ({
      key: `tasks:${t.id}`,
      type: "tasks",
      id: t.id,
      title: t.title,
      snippet: t.snippet,
      meta: [t.list?.name ?? t.goal?.title, t.dueDate && shortDate(t.dueDate)].filter(Boolean).join(" · "),
      done: t.completed,
    })),
    goals: data.goals.map((g) => ({
      key: `goals:${g.id}`,
      type: "goals",
      id: g.id,
      title: g.title,
      snippet: g.snippet || (g.parent ? i18n.t("search.subGoalOf", { title: g.parent.title }) : undefined),
      meta: g.archivedAt ? i18n.t("search.archived") : GOAL_STATUS[g.status],
      href: `/goal/${g.id}`,
      done: g.status === "completed",
    })),
    notes: data.notes.map((n) => ({
      key: `notes:${n.id}`,
      type: "notes",
      id: n.id,
      title: n.title || i18n.t("notes.untitled"),
      snippet: n.snippet,
      meta: shortDate(n.updatedAt),
      href: `/note/${n.id}`,
    })),
    reminders: data.reminders.map((r) => ({
      key: `reminders:${r.id}`,
      type: "reminders",
      id: r.id,
      title: r.title,
      snippet: r.snippet,
      meta: r.status === "done" ? i18n.t("search.done") : r.status === "paused" ? i18n.t("search.paused") : shortDateTime(r.nextAt),
      href: "/reminders",
      done: r.status === "done",
    })),
    habits: data.habits.map((h) => ({
      key: `habits:${h.id}`,
      type: "habits",
      id: h.id,
      title: h.title,
      meta: h.isArchived ? i18n.t("search.archived") : undefined,
      href: "/habits",
    })),
    brainstorms: data.brainstorms.map((b) => ({
      key: `brainstorms:${b.id}`,
      type: "brainstorms",
      id: b.id,
      title: b.content,
      meta: b.status === "processed" ? i18n.t("search.sorted") : shortDate(b.createdAt),
      href: "/brainstorms",
      done: b.status === "processed",
    })),
    lists: data.lists.map((l) => ({
      key: `lists:${l.id}`,
      type: "lists",
      id: l.id,
      title: l.name,
      meta: i18n.t("tasks.count", { count: l.taskCount }),
      href: `/list/${l.id}`,
    })),
    shopping: data.shopping.map((i) => ({
      key: `shopping:${i.id}`,
      type: "shopping",
      id: i.id,
      title: i.name,
      meta: [i.list.name, i.checked ? i18n.t("search.done") : null].filter(Boolean).join(" · "),
      href: `/shopping/${i.list.id}`,
      done: i.checked,
    })),
  };
}
