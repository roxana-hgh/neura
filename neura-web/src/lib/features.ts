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

/** The pastel tokens in index.css (`--pastel-*`). */
export type Pastel = "peach" | "lavender" | "mint" | "butter" | "sky" | "rose" | "blush" | "stone";

/**
 * Each pastel as a tile (fill + mark) and as a mark alone (a sidebar icon).
 * Class names are written out so Tailwind keeps them.
 */
export const PASTEL_STYLES: Record<Pastel, { tile: string; mark: string }> = {
  peach: { tile: "bg-pastel-peach text-pastel-peach-foreground", mark: "text-pastel-peach-foreground" },
  lavender: { tile: "bg-pastel-lavender text-pastel-lavender-foreground", mark: "text-pastel-lavender-foreground" },
  mint: { tile: "bg-pastel-mint text-pastel-mint-foreground", mark: "text-pastel-mint-foreground" },
  butter: { tile: "bg-pastel-butter text-pastel-butter-foreground", mark: "text-pastel-butter-foreground" },
  sky: { tile: "bg-pastel-sky text-pastel-sky-foreground", mark: "text-pastel-sky-foreground" },
  rose: { tile: "bg-pastel-rose text-pastel-rose-foreground", mark: "text-pastel-rose-foreground" },
  blush: { tile: "bg-pastel-blush text-pastel-blush-foreground", mark: "text-pastel-blush-foreground" },
  stone: { tile: "bg-pastel-stone text-pastel-stone-foreground", mark: "text-pastel-stone-foreground" },
};

export type FeatureKey =
  | "home" | "assistant" | "tasks" | "calendar" | "events" | "reminders" | "notes"
  | "brainstorms" | "shopping" | "goals" | "habits" | "focus" | "settings";

/**
 * Every section's icon and colour, in one place: the sidebar draws its icons from here and page
 * headers / empty states pick their tint by the current route. The colour is identity only:
 * actions stay coral (primary).
 */
export const FEATURES: Record<FeatureKey, { icon: LucideIcon; tint: Pastel; paths: string[] }> = {
  home: { icon: Home, tint: "stone", paths: ["/"] },
  assistant: { icon: Stars, tint: "lavender", paths: ["/assistant"] },
  tasks: { icon: CircleCheckBig, tint: "peach", paths: ["/tasks", "/lists", "/list/"] },
  calendar: { icon: Calendar, tint: "sky", paths: ["/calendar"] },
  events: { icon: CalendarClock, tint: "sky", paths: ["/events"] },
  reminders: { icon: Bell, tint: "blush", paths: ["/reminders"] },
  notes: { icon: StickyNote, tint: "butter", paths: ["/notes", "/note/"] },
  brainstorms: { icon: Lightbulb, tint: "lavender", paths: ["/brainstorms"] },
  shopping: { icon: ShoppingBasket, tint: "mint", paths: ["/shopping"] },
  goals: { icon: Target, tint: "rose", paths: ["/goals", "/goal/"] },
  habits: { icon: CalendarCheck2, tint: "mint", paths: ["/habits"] },
  focus: { icon: Timer, tint: "peach", paths: ["/focus"] },
  settings: { icon: Settings, tint: "stone", paths: ["/settings"] },
};

/** The section a route belongs to ("/goal/abc" → goals), or undefined (e.g. 404). */
export function featureForPath(pathname: string): (typeof FEATURES)[FeatureKey] | undefined {
  if (pathname === "/") return FEATURES.home;
  return Object.values(FEATURES).find((f) => f.paths.some((p) => p !== "/" && pathname.startsWith(p)));
}
