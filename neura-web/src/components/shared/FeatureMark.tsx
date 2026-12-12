import { useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { featureForPath, PASTEL_STYLES } from "@/lib/features";

/**
 * The current section's icon on its pastel tile, next to a page title. Picks the section from the
 * route, so pages don't pass anything. Renders nothing on a route that isn't a section.
 */
function FeatureMark({ className }: { className?: string }) {
  const { pathname } = useLocation();
  const feature = featureForPath(pathname);
  if (!feature) return null;
  const { icon: Icon, tint } = feature;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-xl md:size-10",
        PASTEL_STYLES[tint].tile,
        className,
      )}
    >
      <Icon className="size-[18px] md:size-5" />
    </span>
  );
}

export default FeatureMark;
