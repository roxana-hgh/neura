import { useRef, useState, type CSSProperties } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import { useI18n } from "@/i18n/I18nProvider";
import { cn, CONTAINER, FOCUS_RING, REVEAL, SECTION_TITLE } from "@/lib/ui";
import { Shot, type ShotName } from "@/components/Shot";
import { TiltFrame } from "@/components/TiltFrame";

/**
 * A pinned story: the section is four screens tall, the panel stays put and the step follows the scroll.
 * Below 60rem it unpins and each step carries its own screenshot.
 */
export function Workflow() {
  const { t } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const steps = t.workflow.steps;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const next = Math.min(steps.length - 1, Math.floor(v * steps.length * 0.999));
    if (next !== active) setActive(next);
    barRef.current?.style.setProperty("transform", `scaleY(${Math.max(0.02, v)})`);
  });

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + span * ((i + 0.5) / steps.length), behavior: "smooth" });
  };

  return (
    <section
      id="workflow"
      ref={ref}
      className="relative py-(--section-gap-s) md:h-[calc(var(--steps)*80svh+20svh)] md:overflow-x-clip md:py-0"
      style={{ "--steps": steps.length } as CSSProperties}
    >
      <div className="md:sticky md:top-0 md:flex md:h-svh md:items-center md:pt-16">
        <div className={cn(CONTAINER, "grid grid-cols-[minmax(0,1fr)] items-center gap-16 md:grid-cols-[minmax(0,0.74fr)_minmax(0,1.26fr)]")}>
          <div>
            <h2 className={cn(SECTION_TITLE, REVEAL)}>{t.workflow.title}</h2>
            <div className="relative mt-8 md:mt-10">
              <ol className="grid gap-14 md:gap-6 md:ps-6">
                {steps.map((s, i) => (
                  <li
                    key={s.name}
                    className={cn("transition-opacity duration-[420ms] ease-out", i !== active && "md:opacity-40")}
                  >
                    <button
                      type="button"
                      className={cn(
                        "flex items-baseline gap-3 rounded-lg text-start text-[1.375rem] font-[560] tracking-[-0.02em] md:cursor-pointer",
                        FOCUS_RING,
                      )}
                      onClick={() => goTo(i)}
                      aria-current={i === active ? "step" : undefined}
                    >
                      <span className="text-sm font-medium text-muted tabular-nums">{i + 1}</span>
                      <span>{s.name}</span>
                    </button>
                    <p className="mt-1.5 max-w-[30em] text-ink-2">{s.body}</p>
                    <div className="mt-6 md:hidden">
                      <TiltFrame alt={s.alt}>
                        <Shot name={s.shot as ShotName} alt={s.alt} sizes="92vw" />
                      </TiltFrame>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="absolute inset-y-1 start-0 hidden w-px bg-rule md:block" aria-hidden="true">
                <span ref={barRef} className="block h-full origin-top bg-ink" style={{ transform: "scaleY(0.02)" }} />
              </div>
            </div>
          </div>

          <div className="relative hidden aspect-[16/10] w-[128%] md:block">
            {steps.map((s, i) => (
              <div
                key={s.name}
                className={cn(
                  "absolute inset-0 transition-[opacity,translate,scale] duration-[700ms] ease-out",
                  i !== active && "pointer-events-none js:translate-y-6 js:scale-[0.97] js:opacity-0",
                )}
                aria-hidden={i !== active}
              >
                <TiltFrame alt={s.alt}>
                  <Shot name={s.shot as ShotName} alt={s.alt} sizes="(min-width: 75rem) 700px, 60vw" />
                </TiltFrame>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
