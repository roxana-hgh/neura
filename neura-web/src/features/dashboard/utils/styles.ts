/** Keyboard focus for the dashboard's hand-made buttons and links (shadcn controls bring their own). */
export const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40";

/** A row or tile you can press: instant hover and press feedback, plus the focus ring. */
export const PRESSABLE = `${FOCUS_RING} transition-[background-color,transform] duration-150 hover:bg-muted/50 active:bg-muted active:scale-[0.985] motion-reduce:active:scale-100`;

/**
 * The dashboard's type roles. Hierarchy comes from weight and colour, never from bigger sizes:
 * a label names a thing, a title is the thing, meta qualifies it, a figure is a number to read at a glance.
 */
export const TYPE = {
  /** Names a value or a row of chips ("Next up", "Due today", "Check in") */
  label: "text-xs font-medium text-muted-foreground",
  /** The item itself, in a row */
  title: "text-sm font-medium text-foreground",
  /** Secondary line under a title */
  meta: "text-xs text-muted-foreground",
  /** A number read at a glance */
  figure: "text-2xl font-semibold leading-none tracking-tight tabular-nums",
} as const;

/** A pill in the hero's chip rows: a thumb-sized target on phones, compact on desktop. */
export const CHIP = "inline-flex h-8 items-center rounded-full border text-xs lg:h-7";

/** A labelled row of chips in the hero (habit check-ins, "These days"): label column, then the chips. */
export const CHIP_ROW = "flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-4";
export const CHIP_ROW_LABEL = `flex shrink-0 items-center gap-1.5 sm:w-24 sm:pt-1.5 ${TYPE.label}`;
