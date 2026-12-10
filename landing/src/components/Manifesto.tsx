import { useRef, type CSSProperties } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import { useI18n } from "@/i18n/I18nProvider";
import { cn, CONTAINER } from "@/lib/ui";

/**
 * Words light up as the paragraph scrolls through the screen (desktop only).
 * --p defaults to 0 under the `js` class; without scripts, and below 60rem, every word is lit.
 */
export function Manifesto() {
  const { t } = useI18n();
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => ref.current?.style.setProperty("--p", v.toFixed(4)));

  const words = t.manifesto.split(" ");
  return (
    <div className={cn(CONTAINER, "relative z-[3] pt-(--section-gap) pb-(--section-gap-s)")}>
      <p
        ref={ref}
        className="max-w-[26em] text-[1.25rem] leading-[1.4] font-[540] tracking-[-0.03em] text-ink sm:text-[1.5rem] md:text-[clamp(1.5rem,1.6vw+1rem,2.25rem)] md:leading-[1.18] fa:text-[1.125rem] fa:leading-[1.8] fa:tracking-normal sm:fa:text-[1.5rem] md:fa:leading-[1.6]"
        style={{ "--n": words.length } as CSSProperties}
      >
        {words.map((w, i) => (
          <span
            key={i}
            className="manifesto-word md:js:opacity-[clamp(0.16,calc(var(--p,0)*var(--n)*1.25-var(--i)),1)]"
            style={{ "--i": i } as CSSProperties}
          >
            {w}{" "}
          </span>
        ))}
      </p>
    </div>
  );
}
