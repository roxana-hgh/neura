import { useEffect, useRef, type CSSProperties } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useI18n } from "@/i18n/I18nProvider";
import { appLink } from "@/lib/config";
import { btn, cn, CONTAINER, ENTER } from "@/lib/ui";
import { HeroThreads } from "@/components/HeroThreads";
import { renderSrcSet } from "@/components/Render";

const order = (i: number) => ({ "--i": i }) as CSSProperties;
const SOFT = { stiffness: 40, damping: 18, mass: 1 };

/** The same shot under one light: wide beside or above the text, and a taller framing on phones. */
function Lit({ light, className }: { light: "a" | "b"; className?: string }) {
  const first = light === "a";
  return (
    <picture>
      <source media="(min-width: 40rem)" srcSet={renderSrcSet(`hero-${light}`)} sizes="max(100vw, 178svh)" width={2560} height={1440} />
      <img
        src={`/render/hero-m-${light}-800.webp`}
        srcSet={renderSrcSet(`hero-m-${light}`)}
        sizes="100vw"
        width={1200}
        height={1300}
        alt=""
        fetchPriority={first ? "high" : "low"}
        decoding="async"
        draggable={false}
        className={cn("absolute inset-0 size-full object-cover object-[50%_28%] sm:object-center md:object-right-bottom md:squarish:object-contain md:squarish:object-bottom",
          "md:wide:inset-auto md:wide:right-0 md:wide:bottom-0 md:wide:h-full md:wide:w-auto md:wide:aspect-video md:wide:mask-[linear-gradient(to_right,transparent,black_22%)]", className)}
      />
    </picture>
  );
}

/**
 * Loose threads run in from the left and resolve into one folded N.
 * - Light: the shot was rendered under two lights; the pointer and the scroll carry it from one to the other
 *   (a slow cycle until then, and on touch).
 * - Depth: the object turns slightly toward the pointer; the text moves less, the other way.
 * - Scroll: on wide screens the hero holds for a moment while the threads pull tight, the N comes
 *   closer and the two lines part. It is a sticky block, so scrolling itself stays native.
 */
export function Hero() {
  const { t, isRtl } = useI18n();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const pointerLight = useSpring(0, SOFT);
  const px = useSpring(0, SOFT);
  const py = useSpring(0, SOFT);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 32, restDelta: 0.0005 });
  const move = <T extends string | number>(from: T, to: T): T[] => (reduce ? [from, from] : [from, to]);

  const light = useTransform([pointerLight, p] as MotionValue<number>[], ([a, b]: number[]) => Math.min(1, a + b * 1.6));
  const x = useTransform(px, (v) => v * -26);
  const y = useTransform(py, (v) => v * -16);
  const rotateY = useTransform(px, (v) => v * 7);
  const rotateX = useTransform(py, (v) => v * -5);
  const textX = useTransform(px, (v) => v * 8);

  const zoom = useTransform(p, [0, 0.9], move(1, 1.22));
  const turn = useTransform(p, [0, 0.9], move(0, -3.5));
  const objectY = useTransform(p, [0, 0.9], move("0%", "-4%"));
  const objectFade = useTransform(p, [0.55, 0.95], [1, 0]);
  // the lines part away from the ribbon, which stays on the right in both languages
  const line1 = useTransform(p, [0.04, 0.55], move(0, isRtl ? -170 : -110));
  const line2 = useTransform(p, [0.04, 0.55], move(0, isRtl ? -50 : 60));
  const line1Fade = useTransform(p, [0.08, 0.4], [1, 0]);
  const textY = useTransform(p, [0, 0.6], move(0, -70));
  const textFade = useTransform(p, [0.25, 0.6], [1, 0]);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    /** Takes over from the idle light cycle, starting at the brightness it has right now. */
    const takeLight = () => {
      const layer = lightRef.current;
      if (!layer?.classList.contains("motion-safe:animate-relight")) return;
      pointerLight.jump(Number(getComputedStyle(layer).opacity));
      layer.classList.remove("motion-safe:animate-relight");
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      takeLight();
      const nx = e.clientX / window.innerWidth;
      pointerLight.set(Math.min(1, Math.max(0, nx * 1.2 - 0.1)));
      px.set(nx - 0.5);
      py.set(e.clientY / window.innerHeight - 0.5);
    };
    const onLeave = () => { px.set(0); py.set(0); };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [reduce, pointerLight, px, py]);

  return (
    <section ref={ref} id="top" className="relative md:motion-safe:h-[165svh]">
      <div className="relative isolate flex min-h-svh flex-col overflow-clip md:sticky md:top-0 md:h-svh">
        {/* The render is never mirrored in RTL: reversed, the N would read as another letter. */}
        <motion.div
          className="pointer-events-none relative -z-10 mt-16 h-[40svh] min-h-65 w-full perspective-[1400px] sm:aspect-video sm:h-auto md:absolute md:aspect-auto md:inset-x-0 md:top-6 md:-bottom-6 md:mt-0 md:h-auto"
          style={{ opacity: objectFade }}
          aria-hidden="true"
        >
          <div className="absolute inset-0 js:animate-object">
            <motion.div className="absolute inset-0 origin-[72%_45%] md:-inset-4" style={{ x, y, rotateX, rotateY }}>
              <motion.div className="absolute inset-0 origin-[72%_45%]" style={{ scale: zoom, rotate: turn, y: objectY }}>
                <div className="absolute inset-0 origin-[70%_40%] motion-safe:animate-float">
                  <Lit light="a" />
                  <motion.div ref={lightRef} className="relight absolute inset-0 motion-safe:animate-relight" style={{ opacity: light }}>
                    <Lit light="b" />
                  </motion.div>
                  <HeroThreads progress={scrollYProgress} />
                </div>
              </motion.div>
            </motion.div>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-obsidian to-transparent md:h-2/5 md:from-15%" />
        </motion.div>
        {/* keeps the nav readable; outside the moving layer, so it always starts at the very top */}
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-32 bg-linear-to-b from-obsidian/90 to-transparent max-md:hidden" aria-hidden="true" />

        <motion.div
          className={cn(CONTAINER, "relative flex flex-1 flex-col pt-4 pb-10 md:justify-center md:pt-24 md:pb-[21svh]")}
          style={{ y: textY, x: textX, opacity: textFade }}
        >
          {/* RTL: the text keeps to the free half, right-aligned beside the render instead of over it */}
          <div className="fa:md:ms-auto fa:md:w-[54%]">
            <h1 className="text-display font-[430] max-sm:text-[7.6vw] tracking-display md:text-[clamp(2.25rem,4.1vw,4.125rem)] fa:font-semibold fa:leading-[1.35] fa:tracking-normal fa:max-sm:text-[7.6vw] fa:md:text-display">
              <motion.span className="block" style={{ x: line1, opacity: line1Fade }}>
                <span className={cn(ENTER, "block text-silver")} style={order(1)}>{t.hero.title[0]}</span>
              </motion.span>
              <motion.span className="block" style={{ x: line2 }}>
                <span className={cn(ENTER, "block text-platinum")} style={order(2)}>{t.hero.title[1]}</span>
              </motion.span>
            </h1>
            <p className={cn(ENTER, "mt-5 max-w-[27em] text-lead text-silver md:mt-7")} style={order(3)}>{t.hero.sub}</p>
            <div className={cn(ENTER, "mt-7 flex flex-wrap gap-3 max-sm:[&>a]:w-full md:mt-10")} style={order(4)}>
              <a className={btn("primary", "lg")} href={appLink("/signup")}>{t.hero.primary}</a>
              <a className={btn("outline", "lg", "bg-obsidian/40")} href="#how">{t.hero.secondary}</a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
