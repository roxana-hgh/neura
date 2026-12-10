import { useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useI18n } from "@/i18n/I18nProvider";
import { Shot, type ShotName } from "@/components/Shot";
import { TiltFrame } from "@/components/TiltFrame";
import { cn, CONTAINER, FOCUS_RING, REVEAL, SECTION_TITLE } from "@/lib/ui";

export function Features() {
  const { t, isRtl } = useI18n();
  const reduce = useReducedMotion();
  const items = t.features.items;
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const item = items[active];

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const fwd = isRtl ? "ArrowLeft" : "ArrowRight";
    const back = isRtl ? "ArrowRight" : "ArrowLeft";
    let next = -1;
    if (e.key === fwd) next = (active + 1) % items.length;
    if (e.key === back) next = (active - 1 + items.length) % items.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = items.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <section className={cn(CONTAINER, "pt-(--section-gap) pb-(--section-gap-s)")} id="features">
      <h2 className={cn(SECTION_TITLE, REVEAL, "max-w-[18em]")}>{t.features.title}</h2>

      <div
        className={cn(REVEAL, "mt-10 inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full border border-rule bg-paper-2/70 p-1 [scrollbar-width:none]")}
        role="tablist" aria-label={t.features.tabsLabel} onKeyDown={onKey}>
        {items.map((it, i) => (
          <button
            key={it.tab}
            ref={(el) => { tabs.current[i] = el; }}
            type="button"
            role="tab"
            id={`tab-${i}`}
            aria-selected={i === active}
            aria-controls="feature-panel"
            tabIndex={i === active ? 0 : -1}
            className={cn(
              "relative h-8.5 flex-none cursor-pointer rounded-full px-4 text-sm font-[520] text-muted transition-colors duration-200 hover:text-ink aria-selected:text-ink",
              FOCUS_RING,
              "focus-visible:-outline-offset-2",
            )}
            onClick={() => setActive(i)}
          >
            {i === active && (
              <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-[inherit] bg-paper-3 shadow-[inset_0_1px_0_var(--color-glare)]" transition={{ type: "spring", bounce: 0, duration: 0.4 }} />
            )}
            <span className="relative">{it.tab}</span>
          </button>
        ))}
      </div>

      <div
        className="mt-12 grid grid-cols-[minmax(0,1fr)] items-start gap-9 md:grid-cols-[minmax(0,0.62fr)_minmax(0,1.38fr)] md:gap-16"
        id="feature-panel" role="tabpanel" aria-labelledby={`tab-${active}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${item.tab}-text`}
            className="md:sticky md:top-30"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ type: "spring", bounce: 0, duration: 0.35 }}
          >
            <h3 className="text-title font-[560] tracking-[-0.02em]">{item.title}</h3>
            <p className="mt-3 text-ink-2">{item.body}</p>
          </motion.div>
        </AnimatePresence>

        <div className="relative min-w-0">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={item.shot}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.985, filter: "blur(8px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.01, filter: "blur(8px)" }}
              transition={{ type: "spring", bounce: 0, duration: 0.5 }}
            >
              <TiltFrame alt={item.alt} max={3}>
                <Shot name={item.shot as ShotName} alt={item.alt} />
              </TiltFrame>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
