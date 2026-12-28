import { useId } from "react";
import { cn } from "@/lib/ui";

/** The titanium N: two pillars and one band folded over them (redrawn from the app's logo.png). */
export function LogoMark({ size = 26, className }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="130 129 252 254" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#393a37" /><stop offset="0.7" stopColor="#c9cbc8" />
        </linearGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.25" stopColor="#c9cbc8" /><stop offset="1" stopColor="#393a37" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#b8bab9" /><stop offset="0.3" stopColor="#e4e5e2" /><stop offset="0.62" stopColor="#b8bab9" /><stop offset="1" stopColor="#888c8b" />
        </linearGradient>
      </defs>
      <rect x="137" y="200" width="69" height="177" rx="34.5" fill={`url(#${id}l)`} />
      <rect x="306" y="135" width="69" height="177" rx="34.5" fill={`url(#${id}r)`} />
      <path
        fill={`url(#${id}b)`}
        d="M137 250V205C137 162 163 135 195 135C222 135 238 150 250 170L308 268C318 285 328 297 343 297C360 297 375 283 375 262V307C375 350 349 377 317 377C290 377 274 362 262 342L204 244C194 227 184 215 169 215C152 215 137 229 137 250Z"
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-latin text-[1.125rem] font-[520] tracking-[-0.03em] text-platinum", className)} dir="ltr">
      <LogoMark />
      <span lang="en">Neura</span>
    </span>
  );
}
