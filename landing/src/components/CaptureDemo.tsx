import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useI18n } from "@/i18n/I18nProvider";
import { appLink } from "@/lib/config";
import { Icon } from "@/components/Icon";
import { btn, cn, FOCUS_RING, KIND_TILE, KIND_VAR } from "@/lib/ui";

type Phase = "typing" | "thinking" | "done";

/**
 * The capture bar from the app, replaying what it does with five real kinds of input:
 * the text is typed, then it lands as the card Neura's capture review shows.
 * The server renders the first example finished, so the hero reads the same without scripts.
 */
export function CaptureDemo() {
  const { t, lang } = useI18n();
  const reduce = useReducedMotion();
  const examples = t.capture.examples;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("done");
  const [typed, setTyped] = useState(examples[0].text);
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const play = (i: number, delay = 0) => {
    clear();
    setIndex(i);
    const text = examples[i].text;
    if (reduce) {
      setTyped(text);
      setPhase("done");
      return;
    }
    setTyped("");
    setPhase("typing");
    const chars = Array.from(text);
    const step = Math.max(22, Math.min(45, 1400 / chars.length));
    chars.forEach((_, n) => {
      timers.current.push(window.setTimeout(() => setTyped(chars.slice(0, n + 1).join("")), delay + n * step));
    });
    const end = delay + chars.length * step;
    timers.current.push(window.setTimeout(() => setPhase("thinking"), end + 180));
    timers.current.push(window.setTimeout(() => setPhase("done"), end + 820));
  };

  // Replay the first example once the page is up, and again when the language changes.
  useEffect(() => {
    play(0, 900);
    return clear;
  }, [lang, reduce]);

  const ex = examples[index];
  const kind = ex.kind;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3.5" role="group" aria-label={t.capture.label}>
      <div
        className="flex min-h-14.5 items-center gap-3 rounded-[20px] border border-rule-2 bg-paper-2 ps-4 pe-2 shadow-[inset_0_1px_0_var(--color-glare)] transition-[border-color] duration-[420ms] ease-out data-[phase=typing]:border-ink/30"
        data-phase={phase}
      >
        <span className={cn("flex-none text-muted transition-colors", phase === "thinking" && "text-ink")}>
          <Icon name="sparkles" size={18} />
        </span>
        <p className="min-w-0 flex-1 truncate text-base text-ink" aria-live="polite">
          {typed ? <span dir="auto">{typed}</span> : <span className="text-muted">{t.capture.placeholder}</span>}
          {phase === "typing" && (
            <span className="ms-0.5 inline-block h-[1.15em] w-0.5 animate-caret bg-ink align-[-0.2em]" aria-hidden="true" />
          )}
        </p>
        <SendButton />
      </div>

      <div className="relative min-h-42">
        <AnimatePresence mode="popLayout" initial={false}>
          {phase === "done" ? (
            <motion.article
              key={`${lang}-${index}`}
              className={cn("grid gap-2.5 rounded-card border border-rule bg-paper-2 p-4 pb-3.5 text-ink", KIND_VAR[kind])}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.97, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98, filter: "blur(4px)" }}
              transition={{ type: "spring", bounce: 0.12, duration: 0.55 }}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-[520]">
                  <span className={cn(KIND_TILE, "size-6.5")}><Icon name={kind} size={14} /></span>
                  {t.capture.kinds[kind]}
                </span>
                <span className="text-[0.8125rem] text-muted">{t.capture.sorted}</span>
              </div>
              <h3 className="text-lg leading-[1.3] font-[560] tracking-[-0.015em]" dir="auto">{ex.title}</h3>
              <ul className="flex flex-wrap gap-1.5">
                {ex.fields.map((f) => (
                  <li key={f} className="rounded-lg bg-paper-3 px-3 py-1 text-[0.8125rem] text-ink-2" dir="auto">{f}</li>
                ))}
              </ul>
              <a className={btn("primary", "sm", "mt-0.5 justify-self-end")} href={appLink("/signup")}>
                <Icon name="check" size={13} />
                {t.capture.save}
              </a>
            </motion.article>
          ) : (
            <motion.div
              key="pending"
              className="grid min-h-37.5 content-center gap-3 rounded-card border border-rule bg-paper-2 px-5"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              aria-hidden="true"
            >
              <Shimmer on={phase === "thinking"} />
              <Shimmer on={phase === "thinking"} short />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid gap-2">
        <span className="text-[0.8125rem] text-muted">{t.capture.tryOne}</span>
        <div className="flex flex-wrap gap-1.5">
          {examples.map((e, i) => (
            <button
              key={e.chip}
              type="button"
              className={cn(
                "inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-rule px-3 text-[0.8125rem] text-ink-2",
                "transition-[background-color,border-color,color,scale] duration-200 ease-out hover:bg-paper-2 hover:text-ink active:scale-[0.96]",
                "aria-pressed:border-rule-2 aria-pressed:bg-paper-3 aria-pressed:text-ink [&_svg]:text-(--kind)",
                FOCUS_RING,
                KIND_VAR[e.kind],
              )}
              aria-pressed={i === index}
              onClick={() => play(i)}
            >
              <Icon name={e.kind} size={13} />
              <span dir="auto">{e.chip}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The round send button the app's capture bar and composer use (decorative here). */
export function SendButton({ size = 36 }: { size?: number }) {
  return (
    <span
      className="grid flex-none place-items-center rounded-full bg-accent text-accent-ink"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Icon name="arrowUp" size={size > 32 ? 16 : 15} />
    </span>
  );
}

function Shimmer({ on, short = false }: { on: boolean; short?: boolean }) {
  return (
    <span
      className={cn(
        "relative block h-3 overflow-hidden rounded-md bg-paper-3",
        short && "w-[55%]",
        "after:absolute after:inset-0 after:-translate-x-full after:bg-linear-to-r after:from-transparent after:via-ink/10 after:to-transparent",
        on && "after:animate-shimmer",
      )}
    />
  );
}
