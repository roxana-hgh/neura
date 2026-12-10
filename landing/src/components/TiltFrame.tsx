import { useRef, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/ui";

/**
 * A screenshot frame that leans toward the pointer. The shadow slides the other way and a soft
 * glare follows the cursor, so the picture reads as a lit object. Critically damped springs
 * (no overshoot): the pointer carries no momentum here. Touch and reduced motion get a still frame.
 */
export function TiltFrame({ children, max = 5, className, shadowClassName, alt }: {
  children: ReactNode;
  max?: number;
  className?: string;
  shadowClassName?: string;
  /** What a replacement picture should show (data-alt on the slot) */
  alt: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spring = { stiffness: 140, damping: 22, mass: 0.7 };
  const sx = useSpring(px, spring);
  const sy = useSpring(py, spring);

  const rotateX = useTransform(sy, (v) => -v * max);
  const rotateY = useTransform(sx, (v) => v * max);
  const shadowX = useTransform(sx, (v) => -v * 44);
  const shadowY = useTransform(sy, (v) => 36 - v * 44);
  const gx = useTransform(sx, (v) => `${(v + 0.5) * 100}%`);
  const gy = useTransform(sy, (v) => `${(v + 0.5) * 100}%`);
  const glare = useMotionTemplate`radial-gradient(520px circle at ${gx} ${gy}, var(--color-glare), transparent 55%)`;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <div ref={ref} className={cn("group relative perspective-[1400px]", className)} onPointerMove={onMove} onPointerLeave={onLeave}>
      <motion.div
        className={cn("pointer-events-none absolute inset-x-[6%] top-[8%] bottom-0 z-0 rounded-[40px] bg-shadow blur-[48px]", shadowClassName)}
        style={{ x: shadowX, y: shadowY }}
        aria-hidden="true"
      />
      <motion.div
        className="relative z-[1] overflow-hidden rounded-frame bg-paper-2 outline-1 -outline-offset-1 outline-rule-2 transform-3d will-change-transform after:pointer-events-none after:absolute after:inset-0 after:z-[3] after:rounded-[inherit] after:shadow-[inset_0_1px_0_var(--color-glare)]"
        style={{ rotateX, rotateY }}
      >
        <div className="relative aspect-[16/10] overflow-hidden" data-slot="product" data-kind="product" data-alt={alt}>
          {children}
        </div>
        <motion.div
          className="pointer-events-none absolute inset-0 z-[2] opacity-0 mix-blend-screen transition-opacity duration-[420ms] ease-out group-hover:opacity-100"
          style={{ background: glare }}
          aria-hidden="true"
        />
      </motion.div>
    </div>
  );
}
