import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** tailwind-merge must know the theme's own font sizes, or it reads `text-section` as a colour and drops it. */
const twMerge = extendTailwindMerge({
  extend: { theme: { text: ["display", "section", "title", "lead"], tracking: ["display"] } },
});

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/** The page container: capped at 1360px, gutters grow with the screen. */
export const CONTAINER = "mx-auto w-full max-w-page px-(--gutter)";

/** The page's one reveal (IntersectionObserver adds `is-in`; hidden only when scripts run). Stagger with --d. */
export const REVEAL =
  "reveal js:translate-y-[28px] js:opacity-0 transition-[opacity,translate] delay-[calc(var(--d,0)*90ms)] duration-[1000ms] ease-out [&.is-in]:translate-y-0 [&.is-in]:opacity-100";

/** The hero's first paint: each line rises once, staggered by --i. */
export const ENTER = "enter js:animate-enter js:[animation-delay:calc(var(--i,0)*110ms+200ms)]";

export const FOCUS_RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-platinum focus-visible:transition-none";

export const SECTION_TITLE =
  "text-section font-[450] tracking-display text-platinum [&>span]:text-balance fa:font-semibold fa:leading-[1.4] fa:tracking-normal";

export const LEAD = "max-w-[33em] text-lead text-silver";

type Variant = "primary" | "outline" | "ghost";
type Size = "sm" | "md" | "lg" | "icon";

const BTN_BASE =
  "inline-flex select-none items-center justify-center gap-2.5 whitespace-nowrap rounded-full border border-transparent leading-none font-[520] tracking-[-0.01em] no-underline cursor-pointer transition-[background-color,border-color,color,scale] duration-300 ease-out active:scale-[0.98] active:duration-[60ms] fa:tracking-normal";

const BTN_VARIANT: Record<Variant, string> = {
  primary: "bg-platinum text-obsidian hover:bg-silver",
  outline: "border-rule-2 text-platinum hover:border-silver/50 hover:bg-titanium",
  ghost: "text-silver hover:text-platinum",
};

const BTN_SIZE: Record<Size, string> = {
  sm: "h-8 px-3.5 text-[0.8125rem]",
  md: "h-9 px-4 text-[0.8125rem]",
  lg: "h-11 px-5 text-[0.875rem]",
  icon: "size-11 p-0",
};

export const btn = (variant: Variant = "primary", size: Size = "md", extra?: string) =>
  cn(BTN_BASE, BTN_VARIANT[variant], BTN_SIZE[size], FOCUS_RING, extra);
