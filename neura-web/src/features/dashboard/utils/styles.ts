/** Keyboard focus for the dashboard's hand-made buttons and links (shadcn controls bring their own). */
export const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40";

/** A row or tile you can press: instant hover and press feedback, plus the focus ring. */
export const PRESSABLE = `${FOCUS_RING} transition-[background-color,transform] duration-150 hover:bg-muted/50 active:bg-muted active:scale-[0.985] motion-reduce:active:scale-100`;

/** Names a value or a group of rows ("Next step", "Tomorrow", "These days"). */
export const TYPE = { label: "text-xs font-medium text-muted-foreground" } as const;

/** A pill in a chip row: a thumb-sized target on phones, compact on desktop. */
export const CHIP = "inline-flex h-8 items-center rounded-full border text-xs lg:h-7";

/** A labelled row of chips ("These days"): label column, then the chips. */
export const CHIP_ROW = "flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-4";
export const CHIP_ROW_LABEL = `flex shrink-0 items-center gap-1.5 sm:w-24 sm:pt-1.5 ${TYPE.label}`;
