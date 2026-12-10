import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import type { CaptureKind } from "@/i18n/en";

/** tailwind-merge must know the theme's own font sizes, or it reads `text-section` as a colour and drops it. */
const twMerge = extendTailwindMerge({
  extend: { theme: { text: ["display", "section", "title", "lead"], tracking: ["display"], radius: ["card", "frame"] } },
});

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/** The page container: capped at 1200px, gutters grow with the screen. */
export const CONTAINER = "mx-auto w-full max-w-page px-(--gutter)";

/** The page's one reveal (IntersectionObserver adds `is-in`; hidden only when scripts run). */
export const REVEAL =
  "reveal js:translate-y-[18px] js:opacity-0 transition-[opacity,translate] delay-[calc(var(--d,0)*70ms)] duration-[800ms] ease-out [&.is-in]:translate-y-0 [&.is-in]:opacity-100";

/** The hero's first paint: each line rises once, staggered by --i. */
export const ENTER = "enter js:animate-enter js:[animation-delay:calc(var(--i,0)*90ms+60ms)]";

export const FOCUS_RING = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus focus-visible:transition-none";

export const SECTION_TITLE =
  "max-w-[15em] text-section font-[560] tracking-display text-ink fa:font-bold fa:leading-[1.35] fa:tracking-normal";

export const LEAD = "max-w-[34em] text-lead text-ink-2";

type Variant = "primary" | "outline" | "ghost";
type Size = "sm" | "md" | "lg" | "icon";

const BTN_BASE =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full border border-transparent text-[0.875rem] leading-none font-[520] tracking-[-0.005em] no-underline cursor-pointer transition-[background-color,border-color,color,scale] duration-200 ease-out active:scale-[0.97] active:duration-[60ms] disabled:cursor-not-allowed disabled:border-rule disabled:bg-paper-3 disabled:text-muted";

const BTN_VARIANT: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:bg-ink-2",
  outline: "border-rule-2 bg-paper-2/60 text-ink hover:border-ink/25 hover:bg-paper-3",
  ghost: "text-ink-2 hover:bg-paper-2 hover:text-ink",
};

const BTN_SIZE: Record<Size, string> = {
  sm: "h-8 px-3",
  md: "h-9 px-4",
  lg: "h-11 px-6 text-[0.9375rem]",
  icon: "size-8 p-0",
};

export const btn = (variant: Variant = "primary", size: Size = "md", extra?: string) =>
  cn(BTN_BASE, BTN_VARIANT[variant], BTN_SIZE[size], FOCUS_RING, extra);

/** Each capture kind's colour, set as --kind so icons and tiles can share it. */
export const KIND_VAR: Record<CaptureKind, string> = {
  task: "[--kind:var(--color-kind-task)]",
  event: "[--kind:var(--color-kind-event)]",
  reminder: "[--kind:var(--color-kind-reminder)]",
  shopping: "[--kind:var(--color-kind-shopping)]",
  idea: "[--kind:var(--color-kind-idea)]",
  note: "[--kind:var(--color-kind-note)]",
};

/** A tinted icon tile in the kind's colour. */
export const KIND_TILE = "grid place-items-center rounded-lg text-(--kind) bg-[color-mix(in_oklab,var(--kind)_14%,transparent)]";
