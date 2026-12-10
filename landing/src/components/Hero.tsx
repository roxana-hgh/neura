import { useRef, type CSSProperties } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useI18n } from "@/i18n/I18nProvider";
import { appLink } from "@/lib/config";
import { btn, cn, CONTAINER, ENTER } from "@/lib/ui";
import { CaptureDemo } from "@/components/CaptureDemo";
import { Shot } from "@/components/Shot";
import { TiltFrame } from "@/components/TiltFrame";
import { Manifesto } from "@/components/Manifesto";

const order = (i: number) => ({ "--i": i }) as CSSProperties;

export function Hero() {
  const { t } = useI18n();
  const stageRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // The dashboard starts tipped back and settles flat as it scrolls into view.
  const { scrollYProgress } = useScroll({ target: stageRef, offset: ["start end", "start 0.25"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [22, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [0.9, 1]);
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-40, 0]);

  return (
    <>
      <section className="relative isolate pt-30 md:pt-37" id="top">
        <div
          className="pointer-events-none absolute inset-x-0 -top-[10%] -z-10 h-[900px] bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklab,var(--color-ink)_9%,transparent),transparent_70%),radial-gradient(30%_30%_at_78%_18%,color-mix(in_oklab,var(--color-ink)_5%,transparent),transparent_70%)]"
          aria-hidden="true"
        />
        <div className={cn(CONTAINER, "grid grid-cols-[minmax(0,1fr)] items-start gap-16 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-end")}>
          <div>
            <h1
              className={cn(ENTER, "max-w-[9.5em] text-display font-[580] tracking-display fa:font-bold fa:leading-[1.2] fa:tracking-normal")}
              style={order(0)}
            >
              {t.hero.title}
            </h1>
            <p className={cn(ENTER, "mt-5.5 max-w-[30em] text-[1.0625rem] leading-[1.55] text-ink-2")} style={order(1)}>
              {t.hero.sub}
            </p>
            <div className={cn(ENTER, "mt-8 flex flex-wrap gap-3 max-sm:[&>a]:flex-auto")} style={order(2)}>
              <a className={btn("primary", "lg")} href={appLink("/signup")}>{t.hero.primary}</a>
              <a className={btn("outline", "lg")} href="#workflow">{t.hero.secondary}</a>
            </div>
          </div>
          <div className={cn(ENTER, "min-w-0 max-lg:max-w-[560px]")} style={order(3)}>
            <CaptureDemo />
          </div>
        </div>
      </section>

      <section className="relative" aria-label={t.hero.shotAlt}>
        <div
          ref={stageRef}
          className={cn(
            CONTAINER,
            "relative pt-(--section-gap-s) perspective-[1800px]",
            "after:pointer-events-none after:absolute after:inset-x-[-10%] after:-bottom-px after:z-[2] after:h-[45%] after:bg-linear-to-b after:from-transparent after:to-paper after:to-85%",
          )}
        >
          <motion.div className="origin-top will-change-transform" style={{ rotateX, scale, y }}>
            <TiltFrame alt="The Neura dashboard" max={3} shadowClassName="inset-x-[6%] top-[2%] bottom-[40%]">
              <Shot name="dashboard" alt={t.hero.shotAlt} priority />
            </TiltFrame>
          </motion.div>
        </div>
        <Manifesto />
      </section>
    </>
  );
}
