import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight, FolderKanban, Plus } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { FEATURES, PASTEL_STYLES, type FeatureKey } from "@/lib/features";
import { useLanguage } from "@/hooks/useLanguage";
import NeuraLogo from "@/layouts/NeuraLogo";
import { useTasksStore } from "@/features/tasks/stores/tasksStore";
import { getListColorClass } from "@/features/tasks/utils/colorMapper";
import AddNewList from "@/features/tasks/components/lists/AddNewList";
import { useTaskLists } from "@/features/tasks/hooks/useTasks";

interface NavItem {
  labelKey: string;
  url: string;
  /** Icon and colour come from FEATURES */
  feature: FeatureKey;
  /** Other routes that belong to this item (a goal page lights up "Goals") */
  also?: string[];
}

// Menu groups (labels are translation keys). The first group has no heading.
const groups: { labelKey?: string; items: NavItem[] }[] = [
  {
    items: [
      { labelKey: "nav.home", url: "/", feature: "home" },
      { labelKey: "nav.assistant", url: "/assistant", feature: "assistant" },
    ],
  },
  {
    labelKey: "nav.groups.plan",
    items: [
      { labelKey: "nav.tasks", url: "/tasks", feature: "tasks" },
      { labelKey: "nav.calendar", url: "/calendar", feature: "calendar" },
      { labelKey: "nav.events", url: "/events", feature: "events" },
      { labelKey: "nav.reminders", url: "/reminders", feature: "reminders" },
    ],
  },
  {
    labelKey: "nav.groups.capture",
    items: [
      { labelKey: "nav.notes", url: "/notes", feature: "notes", also: ["/note/"] },
      { labelKey: "nav.brainstorms", url: "/brainstorms", feature: "brainstorms" },
      { labelKey: "nav.shopping", url: "/shopping", feature: "shopping" },
    ],
  },
  {
    labelKey: "nav.groups.grow",
    items: [
      { labelKey: "nav.goals", url: "/goals", feature: "goals", also: ["/goal/"] },
      { labelKey: "nav.habits", url: "/habits", feature: "habits" },
      { labelKey: "nav.focus", url: "/focus", feature: "focus" },
    ],
  },
];

/** A menu icon in its section's colour (the colour is identity; the active item stays coral). */
function FeatureIcon({ feature }: { feature: FeatureKey }) {
  const { icon: Icon, tint } = FEATURES[feature];
  return <Icon className={PASTEL_STYLES[tint].mark} />;
}

const PROJECTS_KEY = "neura-sidebar-projects-open";

function readProjectsOpen() {
  try {
    return localStorage.getItem(PROJECTS_KEY) === "1";
  } catch {
    return false;
  }
}

const isActiveItem = (pathname: string, item: NavItem) =>
  item.url === "/"
    ? pathname === "/"
    : pathname === item.url || pathname.startsWith(`${item.url}/`) || !!item.also?.some((p) => pathname.startsWith(p));

export function SidebarNav() {
  const { t } = useTranslation();
  // the sidebar sits on the reading-start side: right in Persian
  const { isRtl } = useLanguage();
  const { data: taskLists } = useTaskLists();
  const setLists = useTasksStore((s) => s.setLists);
  const { isMobile, setOpenMobile } = useSidebar();
  const { pathname } = useLocation();

  useEffect(() => {
    if (taskLists) setLists(taskLists);
  }, [taskLists, setLists]);

  // Close mobile off-canvas sidebar whenever the route changes
  useEffect(() => {
    if (isMobile) setOpenMobile(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // projects start closed; the choice is remembered, and a list page opens them
  const onList = pathname.startsWith("/list/") || pathname === "/lists";
  const [projectsOpen, setProjectsOpen] = useState(() => readProjectsOpen() || onList);
  const [seenPath, setSeenPath] = useState(pathname);
  if (pathname !== seenPath) {
    setSeenPath(pathname);
    if (onList) setProjectsOpen(true);
  }
  const toggleProjects = (open: boolean) => {
    setProjectsOpen(open);
    try {
      localStorage.setItem(PROJECTS_KEY, open ? "1" : "0");
    } catch {
      // storage blocked: it just won't be remembered
    }
  };

  return (
    <Sidebar collapsible="icon" side={isRtl ? "right" : "left"}>
      <SidebarHeader>
        <Link to="/" aria-label={t("nav.homeLink")} className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
          <NeuraLogo />
          <span className="text-xl font-semibold tracking-tight group-data-[collapsible=icon]:hidden">Neura</span>
        </Link>
      </SidebarHeader>

      <SidebarContent className="gap-0">
        {groups.map((group, i) => (
          <SidebarGroup key={group.labelKey ?? i} className="py-1">
            {group.labelKey && <SidebarGroupLabel className="h-7">{t(group.labelKey as "nav.groups.plan")}</SidebarGroupLabel>}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={isActiveItem(pathname, item)} tooltip={t(item.labelKey as "nav.home")}>
                      <Link to={item.url}>
                        <FeatureIcon feature={item.feature} />
                        <span>{t(item.labelKey as "nav.home")}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}

        <Collapsible
          open={projectsOpen}
          onOpenChange={toggleProjects}
          className="group/projects group-data-[collapsible=icon]:hidden"
        >
          <SidebarGroup className="py-1">
            <SidebarGroupLabel asChild className="h-7">
              <CollapsibleTrigger className="w-full gap-1 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
                <ChevronRight className="transition-transform duration-200 group-data-[state=open]/projects:rotate-90 rtl:group-data-[state=open]/projects:-rotate-90 motion-reduce:transition-none" />
                <span className="flex-1 text-start">{t("nav.projects")}</span>
                {!!taskLists?.length && (
                  <span className="me-6 text-[11px] tabular-nums text-sidebar-foreground/60">{taskLists.length}</span>
                )}
              </CollapsibleTrigger>
            </SidebarGroupLabel>
            <AddNewList
              trigger={
                <SidebarGroupAction title={t("nav.newList")} aria-label={t("nav.newList")} className="top-2">
                  <Plus />
                </SidebarGroupAction>
              }
            />

            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {taskLists?.map((list) => (
                    <SidebarMenuItem key={list.id}>
                      <SidebarMenuButton asChild size="sm" isActive={pathname === `/list/${list.id}`}>
                        <Link to={`/list/${list.id}`}>
                          <span className={cn("ms-1 size-2 shrink-0 rounded-full", getListColorClass(list.color))} />
                          <span dir="auto">{list.name}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild size="sm" isActive={pathname === "/lists"} className="text-sidebar-foreground/70">
                      <Link to="/lists">
                        <FolderKanban />
                        <span>{t("nav.allLists")}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>
      </SidebarContent>

      <SidebarFooter className="border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={pathname === "/settings"} tooltip={t("nav.settings")}>
              <Link to="/settings">
                <FeatureIcon feature="settings" />
                <span>{t("nav.settings")}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

export default SidebarNav;
