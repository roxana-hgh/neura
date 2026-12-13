import {
  Bell,
  Calendar,
  CalendarCheck2,
  CalendarClock,
  CircleCheckBig,
  Home,
  Lightbulb,
  Settings,
  ShoppingBasket,
  Stars,
  StickyNote,
  Target,
  Timer,
  type LucideIcon,
} from "lucide-react";

export type FeatureKey =
  | "home" | "assistant" | "tasks" | "calendar" | "events" | "reminders" | "notes"
  | "brainstorms" | "shopping" | "goals" | "habits" | "focus" | "settings";

/**
 * Every section's icon, in one place: the sidebar draws its icons from here and page headers
 * pick theirs by the current route. Icons are one neutral colour; actions stay primary.
 */
export const FEATURES: Record<FeatureKey, { icon: LucideIcon; paths: string[] }> = {
  home: { icon: Home, paths: ["/"] },
  assistant: { icon: Stars, paths: ["/assistant"] },
  tasks: { icon: CircleCheckBig, paths: ["/tasks", "/lists", "/list/"] },
  calendar: { icon: Calendar, paths: ["/calendar"] },
  events: { icon: CalendarClock, paths: ["/events"] },
  reminders: { icon: Bell, paths: ["/reminders"] },
  notes: { icon: StickyNote, paths: ["/notes", "/note/"] },
  brainstorms: { icon: Lightbulb, paths: ["/brainstorms"] },
  shopping: { icon: ShoppingBasket, paths: ["/shopping"] },
  goals: { icon: Target, paths: ["/goals", "/goal/"] },
  habits: { icon: CalendarCheck2, paths: ["/habits"] },
  focus: { icon: Timer, paths: ["/focus"] },
  settings: { icon: Settings, paths: ["/settings"] },
};

/** The section a route belongs to ("/goal/abc" → goals), or undefined (e.g. 404). */
export function featureForPath(pathname: string): (typeof FEATURES)[FeatureKey] | undefined {
  if (pathname === "/") return FEATURES.home;
  return Object.values(FEATURES).find((f) => f.paths.some((p) => p !== "/" && pathname.startsWith(p)));
}
