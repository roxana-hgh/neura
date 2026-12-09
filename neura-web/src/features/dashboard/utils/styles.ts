/** Keyboard focus for the dashboard's hand-made buttons and links (shadcn controls bring their own). */
export const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40";

/** A row or tile you can press: instant hover and press feedback, plus the focus ring. */
export const PRESSABLE = `${FOCUS_RING} transition-[background-color,transform] duration-150 hover:bg-muted/50 active:bg-muted active:scale-[0.985] motion-reduce:active:scale-100`;
