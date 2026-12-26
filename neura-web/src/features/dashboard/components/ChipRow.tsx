import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { CHIP, FOCUS_RING } from "@/features/dashboard/utils/styles";

interface Props {
  children: ReactNode;
  /** Always visible after the chips (an "add" button) */
  trailing?: ReactNode;
  /** Show every chip, whatever the toggle says (while one is being added or edited) */
  forceOpen?: boolean;
}

const GAP = 6; // gap-1.5

/** How many lines these widths take when they wrap. */
function countLines(widths: number[], lineWidth: number) {
  let lines = 1;
  let x = 0;
  for (const width of widths) {
    if (x > 0 && x + width > lineWidth + 0.5) {
      lines++;
      x = 0;
    }
    x += width + GAP;
  }
  return lines;
}

/** Laid out for measuring, but not shown, clickable or in the tab order. */
const MEASURE_ONLY = "invisible absolute start-0 top-0";

/**
 * Chips kept to one line (two while the dashboard is a single column), the rest behind a "4 more" chip,
 * so the hero keeps its height however many habits or focuses there are.
 */
export default function ChipRow({ children, trailing, forceOpen = false }: Props) {
  const { t } = useTranslation();
  const maxLines = useIsMobile() ? 2 : 1;
  const row = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // how many chips fit in the allowed lines, next to the controls; null until measured
  const [fits, setFits] = useState<number | null>(null);

  const chips = Children.toArray(children);
  const total = chips.length;
  const hidden = fits === null ? 0 : Math.max(0, total - fits);
  const expanded = open || forceOpen;
  const hasTrailing = !!trailing;

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const width = (item: Element) => item.getBoundingClientRect().width;
      const items = Array.from(el.children);
      const widths = items.slice(0, total).map(width);
      const toggle = width(items[total]);
      const add = hasTrailing ? [width(items[total + 1])] : [];
      const lineWidth = width(el);

      let count = total;
      if (countLines([...widths, ...add], lineWidth) > maxLines) {
        // at least one chip always shows
        do count--;
        while (count > 1 && countLines([...widths.slice(0, count), toggle, ...add], lineWidth) > maxLines);
      }
      setFits(count);
    });
    observer.observe(el);
    for (const item of el.children) observer.observe(item);
    return () => observer.disconnect();
  }, [total, maxLines, hasTrailing]);

  return (
    <div ref={row} className="relative flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
      {chips.map((chip, i) => (
        <div
          key={(chip as { key?: string }).key ?? i}
          className={cn("flex max-w-full min-w-0", !expanded && fits !== null && i >= fits && MEASURE_ONLY)}
        >
          {chip}
        </div>
      ))}
      <div className={cn("flex shrink-0", (hidden === 0 || forceOpen) && MEASURE_ONLY)}>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={cn(
            CHIP,
            "gap-1 border-transparent bg-muted ps-3 pe-2 font-medium whitespace-nowrap text-foreground transition-colors hover:bg-foreground/15",
            FOCUS_RING,
          )}
        >
          {open ? t("dashboard.chips.showLess") : t("dashboard.chips.more", { count: hidden })}
          <ChevronDown className={cn("size-3.5 transition-transform motion-reduce:transition-none", open && "rotate-180")} />
        </button>
      </div>
      {trailing && <div className="flex shrink-0">{trailing}</div>}
    </div>
  );
}
