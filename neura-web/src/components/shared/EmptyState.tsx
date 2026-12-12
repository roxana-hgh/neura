import type { ElementType, ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { featureForPath, PASTEL_STYLES, type Pastel } from "@/lib/features";

interface EmptyStateProps {
  icon: ElementType;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  /** Smaller, borderless version for use inside a card */
  compact?: boolean;
  /** Tile colour; defaults to the current section's (from the route) */
  tint?: Pastel;
  className?: string;
}

/** Nothing here yet: the icon on a pastel tile inside two thin rings, a title, a line, an action. */
function EmptyState({ icon: Icon, title, description, action, compact, tint, className }: EmptyStateProps) {
  const { pathname } = useLocation();
  const pastel = tint ?? featureForPath(pathname)?.tint ?? "stone";

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 text-center",
        compact ? "px-4 py-8" : "rounded-2xl border border-border bg-card px-6 py-14",
        className
      )}
    >
      <div aria-hidden="true" className={cn("relative flex items-center justify-center", compact ? "size-20" : "size-28")}>
        <span className="absolute inset-0 rounded-full border border-dashed border-foreground/12" />
        <span className={cn("absolute rounded-full border border-foreground/8", compact ? "inset-2.5" : "inset-3.5")} />
        <span
          className={cn(
            "relative flex items-center justify-center rounded-2xl rotate-[-6deg] shadow-xs",
            PASTEL_STYLES[pastel].tile,
            compact ? "size-10" : "size-13"
          )}
        >
          <Icon className={cn("rotate-[6deg]", compact ? "size-5" : "size-6")} />
        </span>
      </div>
      <div className="max-w-xs">
        <p className={cn("font-semibold tracking-tight", compact ? "text-sm" : "text-base")}>{title}</p>
        {description && <p className="mt-1 text-sm text-pretty text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export default EmptyState;
