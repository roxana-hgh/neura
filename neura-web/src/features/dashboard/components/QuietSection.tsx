import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useDashboardStore } from "@/features/dashboard/stores/dashboardStore";
import { FOCUS_RING } from "@/features/dashboard/utils/styles";

interface Props {
  id: string;
  icon: ReactNode;
  title: string;
  viewAllTo?: string;
  children: ReactNode;
  className?: string;
}

/** A secondary part of the dashboard: a card on the same grid, folded on phones until it's opened. */
export default function QuietSection({ id, icon, title, viewAllTo, children, className }: Props) {
  const { t } = useTranslation();
  const open = useDashboardStore((s) => !!s.openSections[id]);
  const toggle = useDashboardStore((s) => s.toggleSection);

  return (
    <section aria-labelledby={`${id}-title`} className={cn("min-w-0 rounded-xl border border-border bg-card px-2 py-1.5 md:pt-3 md:pb-2.5", className)}>
      <div className="flex items-center justify-between gap-2 px-2">
        <h2 id={`${id}-title`} className="min-w-0 flex-1 text-sm font-semibold tracking-tight">
          <span className="flex items-center gap-2 max-md:hidden">{icon}{title}</span>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-body`}
            onClick={() => toggle(id)}
            className={cn("flex min-h-10 w-full items-center gap-2 rounded-md text-start md:hidden", FOCUS_RING)}
          >
            {icon}
            {title}
            <ChevronDown className={cn("size-4 text-muted-foreground transition-transform motion-reduce:transition-none", open && "rotate-180")} />
          </button>
        </h2>
        {viewAllTo && (
          <Link to={viewAllTo} className={cn("inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground", FOCUS_RING)}>
            {t("common.viewAll")} <ChevronRight className="size-3.5" />
          </Link>
        )}
      </div>
      <div id={`${id}-body`} className={cn("pt-1.5", !open && "max-md:hidden")}>{children}</div>
    </section>
  );
}
