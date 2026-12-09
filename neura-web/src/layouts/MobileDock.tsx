import { useMemo, type ComponentType } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarCheck2, CircleCheckBig, Lightbulb, Menu, Sparkles } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { useTasks } from "@/features/tasks/hooks/useTasks";
import { getTaskStats } from "@/features/tasks/utils/taskStats";
import { useBrainstorms } from "@/features/brainstorms/hooks/useBrainstorms";
import { isNew } from "@/features/brainstorms/lib/brainstormText";
import { hidesDock } from "@/layouts/bottomChrome";
import { cn } from "@/lib/utils";

interface DockTab {
  to: string;
  labelKey: "dock.tasks" | "dock.habits" | "dock.ideas" | "dock.assistant";
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  /** Routes that light this tab up (besides `to` itself) */
  match: RegExp;
}

const TABS: DockTab[] = [
  { to: "/tasks", labelKey: "dock.tasks", icon: CircleCheckBig, match: /^\/(tasks|lists?)(\/|$)/ },
  { to: "/habits", labelKey: "dock.habits", icon: CalendarCheck2, match: /^\/habits(\/|$)/ },
  { to: "/brainstorms", labelKey: "dock.ideas", icon: Lightbulb, match: /^\/brainstorms(\/|$)/ },
  { to: "/assistant", labelKey: "dock.assistant", icon: Sparkles, match: /^\/assistant(\/|$)/ },
];

const slotClass =
  "relative flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full text-[10px] leading-none font-medium transition-[color,background-color,transform] duration-200 outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/40 active:scale-[0.92] [-webkit-tap-highlight-color:transparent]";
const activeClass = "bg-primary/10 text-primary dark:bg-primary/15";
const idleClass = "text-muted-foreground hover:text-foreground";

/** Small count / dot on a tab icon */
function DockBadge({ count, tone }: { count?: number; tone: "rose" | "primary" | "violet" }) {
  const toneClass = {
    rose: "bg-rose-500 text-white",
    primary: "bg-primary text-primary-foreground",
    violet: "bg-violet-500 text-white",
  }[tone];

  if (count === undefined) {
    return <span className={cn("absolute -top-0.5 -end-0.5 size-2 rounded-full ring-2 ring-card", toneClass)} />;
  }
  return (
    <span
      className={cn(
        "absolute -top-1.5 -end-2.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-semibold tabular-nums ring-2 ring-card",
        toneClass,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/**
 * Bottom tab bar on phones (< md): a floating pill with the main modules and a Menu slot
 * that opens the sidebar. The `CaptureBar` sits right above it; the dock hides while the user types there.
 */
function MobileDock() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { openMobile, setOpenMobile } = useSidebar();
  const { data: tasks } = useTasks();
  const { data: inbox } = useBrainstorms("inbox");

  const stats = useMemo(() => getTaskStats(tasks ?? []), [tasks]);
  const dueCount = stats.overdue + stats.dueToday;
  const hasFreshIdeas = inbox?.some(isNew) ?? false;

  if (hidesDock(pathname)) return null;

  // pages without a tab of their own (goals, notes, settings…) live "in the menu"
  const elsewhere = pathname !== "/" && !TABS.some((t) => t.match.test(pathname));
  const menuActive = openMobile || elsewhere;

  return (
    <nav
      aria-label={t("dock.main")}
      className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] inset-x-3 z-30 md:hidden group-has-[[data-capture-bar]:focus-within]/app:hidden fill-mode-backwards animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="flex h-14 items-stretch gap-0.5 rounded-full border border-border/70 bg-card/80 p-1 shadow-lg shadow-black/[0.06] backdrop-blur-xl dark:bg-card/70 dark:shadow-black/40">
       <button
          type="button"
          onClick={() => setOpenMobile(true)}
          aria-label={t("dock.openMenu")}
          aria-expanded={openMobile}
          className={cn(slotClass, menuActive ? activeClass : idleClass)}
        >
          <Menu className="size-5" strokeWidth={menuActive ? 2.25 : 1.75} />
          <span>{t("dock.menu")}</span>
        </button>
        {TABS.map((tab) => {
          const active = tab.match.test(pathname);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? "page" : undefined}
              className={cn(slotClass, active ? activeClass : idleClass)}
            >
              <span className="relative">
                <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} />
                {tab.to === "/tasks" && dueCount > 0 && (
                  <DockBadge count={dueCount} tone={stats.overdue ? "rose" : "primary"} />
                )}
                {tab.to === "/brainstorms" && hasFreshIdeas && <DockBadge tone="violet" />}
              </span>
              <span className="max-w-full truncate px-0.5">{t(tab.labelKey)}</span>
            </Link>
          );
        })}

        
      </div>
    </nav>
  );
}

export default MobileDock;
