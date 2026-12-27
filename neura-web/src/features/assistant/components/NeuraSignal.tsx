import { cn } from "@/lib/utils";
import type { SignalState } from "@/features/assistant/lib/signal";

/**
 * Neura's mark, "the guiding signal": a point, a pointer and an open orbit around them.
 * Decorative (the state is always written next to it). Motion lives in `index.css`.
 */
export function NeuraSignal({ state = "idle", className }: { state?: SignalState; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      aria-hidden
      data-state={state}
      className={cn("neura-signal size-5 shrink-0", className)}
    >
      <g className="sig-turn">
        {/* the gap in the orbit sits at the upper right, where the satellite is */}
        <circle className="sig-orbit" cx="12" cy="12" r="9" pathLength={100} transform="rotate(-13 12 12)" />
        <circle className="sig-inner" cx="12" cy="12" r="5.6" pathLength={100} strokeDasharray="30 70" strokeWidth={1.3} transform="rotate(120 12 12)" />
        <path d="M14.6 9.4 16.4 7.6" />
        <circle cx="18.4" cy="5.6" r="1.5" fill="currentColor" stroke="none" />
      </g>
      <circle className="sig-core" cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
    </svg>
  );
}
