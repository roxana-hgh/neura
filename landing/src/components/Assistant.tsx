import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useI18n } from "@/i18n/I18nProvider";
import { cn, CONTAINER, LEAD, REVEAL, SECTION_TITLE } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import { LogoTile } from "@/components/Logo";
import { SendButton } from "@/components/CaptureDemo";

/** The thread plays once when it scrolls into view; the server renders it complete. */
export function Assistant() {
  const { t, lang } = useI18n();
  const reduce = useReducedMotion();
  const thread = t.assistant.thread;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const [shown, setShown] = useState(thread.length);
  const [typing, setTyping] = useState(false);

  // Hide the thread before it is seen (it sits well below the first screen), then play it.
  useEffect(() => {
    if (reduce) return;
    if (!inView) {
      setShown(0);
      return;
    }
    const ids: number[] = [];
    let at = 300;
    thread.forEach((m, i) => {
      if (m.from === "bot") {
        ids.push(window.setTimeout(() => setTyping(true), at));
        at += 1100;
      }
      ids.push(window.setTimeout(() => { setTyping(false); setShown(i + 1); }, at));
      at += m.from === "bot" ? 900 : 650;
    });
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [inView, reduce, lang, thread]);

  return (
    <section
      className={cn(CONTAINER, "grid grid-cols-[minmax(0,1fr)] items-center gap-9 py-(--section-gap) md:grid-cols-2 md:gap-16")}
      id="assistant"
    >
      <div>
        <h2 className={cn(SECTION_TITLE, REVEAL)}>{t.assistant.title}</h2>
        <p className={cn(LEAD, REVEAL, "mt-5")}>{t.assistant.lead}</p>
        <ul className={cn(REVEAL, "mt-7 grid gap-3 text-ink-2")}>
          {t.assistant.checks.map((c) => (
            <li key={c} className="flex items-baseline gap-2.5">
              <Icon name="check" size={16} className="flex-none translate-y-0.5 text-ink" />
              {c}
            </li>
          ))}
        </ul>
      </div>

      <div ref={ref} className="grid grid-rows-[auto_1fr_auto] overflow-hidden rounded-[20px] border border-rule bg-paper-2">
        <div className="flex items-center gap-2.5 border-b border-rule px-4.5 py-3.5 text-sm font-[520]">
          <LogoTile className="size-6 rounded-[7px]" size={13} />
          <span>{t.assistant.chatTitle}</span>
          <span className="ms-auto text-[0.8125rem] font-normal text-muted">{t.assistant.online}</span>
        </div>
        <div className="flex flex-col gap-3 px-4.5 py-5 sm:min-h-95">
          <AnimatePresence initial={false}>
            {thread.slice(0, shown).map((m, i) => (
              <motion.div
                key={`${lang}-${i}`}
                className={cn(
                  "max-w-[86%] text-[0.9375rem] leading-normal",
                  m.from === "user" ? "self-end rounded-[16px] rounded-ee-[4px] bg-paper-3 px-3.5 py-2.5" : "self-start text-ink-2",
                )}
                lang={m.lang}
                initial={reduce ? false : { opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", bounce: 0, duration: 0.4 }}
              >
                <p>{m.text}</p>
                {m.badges && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.badges.map((b) => (
                      <span key={b} className="inline-flex items-center gap-1 rounded-lg border border-rule-2 px-2 py-1 text-[0.8125rem] text-ink">
                        <Icon name="check" size={12} />
                        {b}
                      </span>
                    ))}
                  </div>
                )}
              </motion.div>
            ))}
            {typing && (
              <motion.div
                key="typing"
                className="inline-flex gap-1 self-start py-3 [&>i]:size-1.5 [&>i]:animate-dot [&>i]:rounded-full [&>i]:bg-muted [&>i:nth-child(2)]:[animation-delay:0.15s] [&>i:nth-child(3)]:[animation-delay:0.3s]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                aria-hidden="true"
              >
                <i /><i /><i />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="mx-3 mb-3 flex items-center justify-between gap-3 rounded-[16px] border border-rule-2 py-2 ps-4 pe-2 text-sm text-muted">
          <span>
            {t.assistant.input}{" "}
            <bdi lang="en" dir="ltr"><b className="font-[520] text-ink">{t.assistant.inputMention}</b></bdi>
          </span>
          <SendButton size={32} />
        </div>
      </div>
    </section>
  );
}
