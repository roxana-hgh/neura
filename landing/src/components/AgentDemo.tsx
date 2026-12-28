import { useEffect, useRef, useState, type ReactNode } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { useI18n } from "@/i18n/I18nProvider";
import { btn, cn, CONTAINER, LEAD, REVEAL, SECTION_TITLE } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";

/** Beats of the demo: 0 nothing, 1 the request, 2-5 each step running, 6 the reply, 7 the preview, 8 waiting for approval. */
const END = 8;
const DELAY = [500, 1000, 1300, 1200, 1300, 1500, 1500, 1300];
/** The last beat at which each of the six steps is still running. */
const STEP_AT = [2, 3, 4, 5, 7, 8];
type Decision = "draft" | "saved" | "rejected";

/** Always in the page (so nothing jumps and it reads without scripts); only its visibility is played. */
function Beat({ on, children, className }: { on: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cn("transition-[opacity,translate] duration-700 ease-out", on ? "opacity-100" : "translate-y-3 opacity-0", className)} aria-hidden={!on}>
      {children}
    </div>
  );
}

/** A scripted demo of the real flow: read, propose, wait. It never calls the API; the buttons only change this page. */
export function AgentDemo() {
  const { t } = useI18n();
  const d = t.agent;
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const [beat, setBeat] = useState(END); // the server renders it finished
  const [decision, setDecision] = useState<Decision>("draft");

  // Rewind while it is still below the fold, then play once it's seen.
  useEffect(() => { if (!reduce) setBeat(0); }, [reduce]);
  useEffect(() => {
    if (reduce || !inView || beat >= END) return;
    const id = window.setTimeout(() => setBeat((b) => b + 1), DELAY[beat]);
    return () => window.clearTimeout(id);
  }, [reduce, inView, beat]);

  const replay = () => { setDecision("draft"); setBeat(reduce ? END : 0); };
  const running = beat >= 2 && beat <= 5 ? beat - 2 : -1;
  const waiting = beat >= END;
  const status = d.preview[decision];
  const note = decision === "draft" ? d.preview.note : decision === "saved" ? d.preview.savedNote : d.preview.rejectedNote;

  return (
    <section id="how" className="pt-(--section-gap)">
      <div className={cn(CONTAINER, "grid gap-8 md:grid-cols-12 md:items-end")}>
        <h2 className={cn(SECTION_TITLE, REVEAL, "md:col-span-8")}>
          <span className="block text-mist">{d.title[0]}</span>
          <span className="block">{d.title[1]}</span>
        </h2>
        <p className={cn(LEAD, REVEAL, "md:col-span-4")}>{d.lead}</p>
      </div>

      <div className={cn(CONTAINER, REVEAL, "mt-12 md:mt-16")}>
        <div ref={ref} className="overflow-clip rounded-[20px] border border-rule bg-panel">
          <ol className="grid grid-cols-6 border-b border-rule" aria-label={d.stepsLabel}>
            {d.steps.map((label, i) => {
              const from = i === 0 ? 2 : STEP_AT[i - 1] + 1;
              const finished = i === 5 ? waiting && decision !== "draft" : beat > STEP_AT[i];
              const current = !finished && beat >= from;
              return (
                <li
                  key={label}
                  aria-current={current ? "step" : undefined}
                  className={cn("relative border-e border-rule py-4 text-[0.8125rem] leading-snug transition-colors duration-500 last:border-0 max-md:py-2 md:px-5", current ? "text-platinum" : finished ? "text-silver" : "text-mist")}
                >
                  <span className="max-md:sr-only">{label}</span>
                  <span className={cn("absolute inset-x-0 -bottom-px h-px origin-[0_50%] bg-silver transition-transform duration-1000 ease-out rtl:origin-[100%_50%]", finished || current ? "scale-x-100" : "scale-x-0", current && "bg-platinum")} />
                </li>
              );
            })}
          </ol>
          <p className="border-b border-rule px-5 py-3 text-[0.875rem] text-platinum md:hidden" aria-hidden="true">
            {d.steps[Math.max(0, STEP_AT.findIndex((at) => beat <= at))]}
          </p>

          <div className="grid md:grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)]">
            {/* Conversation */}
            <div className="flex flex-col gap-7 p-5 md:min-h-[560px] md:p-9">
              <Beat on={beat >= 1} className="ms-8 self-end rounded-[16px] rounded-ee-[4px] bg-titanium px-4.5 py-3.5 text-[0.9375rem] leading-normal">
                {d.request}
              </Beat>

              <Beat on={beat >= 2} className="flex gap-3.5">
                <LogoMark size={24} className="mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="grid text-[0.9375rem] [&>*]:col-start-1 [&>*]:row-start-1">
                    <p className={cn("flex items-center gap-2.5 transition-opacity duration-500", running < 0 && "opacity-0")} aria-hidden={running < 0}>
                      <Icon name="loader" size={15} className="shrink-0 text-silver motion-safe:animate-spin-slow" />
                      {d.working[Math.max(0, running)]}
                    </p>
                    <p className={cn("font-[520] transition-opacity duration-500", beat < 6 && "opacity-0")} aria-hidden={beat < 6} lang="en" dir="auto">Neura</p>
                  </div>
                  <ul className="mt-3.5 grid gap-2 border-s border-rule-2 ps-4 text-[0.875rem] text-silver">
                    {d.done.map((s, i) => (
                      <li key={s.label} className={cn("flex items-center gap-2.5 transition-opacity duration-500", beat < i + 3 && "opacity-0")} aria-hidden={beat < i + 3}>
                        <Icon name="check" size={14} className="shrink-0" />
                        {s.label}
                        <span className="text-mist tabular-nums">{s.count}</span>
                      </li>
                    ))}
                  </ul>
                  <Beat on={beat >= 6} className="mt-5 text-[0.9375rem] leading-relaxed">{d.reply}</Beat>
                </div>
              </Beat>
              <p className="mt-auto rounded-[14px] border border-rule-2 px-4.5 py-3.5 text-[0.9375rem] text-mist max-md:hidden" aria-hidden="true">{d.composer}</p>
            </div>

            {/* Action preview */}
            <div className="border-rule bg-obsidian/50 p-5 max-md:border-t md:border-s md:p-9">
              <Beat on={beat >= 7}>
                <div className="overflow-clip rounded-[16px] border border-rule-2 bg-titanium" inert={!waiting}>
                  <header className="flex items-start gap-4 px-5 pt-4.5 pb-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-[0.8125rem] text-silver">{d.preview.kinds}</p>
                      <h3 className="mt-0.5 text-[1.0625rem] font-[520]">{d.preview.title}</h3>
                    </div>
                    <span role="status" className="mt-0.5 inline-flex shrink-0 items-center gap-2 text-[0.8125rem] text-platinum">
                      <span className={cn("size-1.5 rounded-full border border-silver", decision === "saved" && "bg-platinum")} />
                      {status}
                    </span>
                  </header>
                  {d.preview.groups.map((g) => (
                    <div key={g.day} className="border-t border-rule px-5 py-3.5">
                      <h4 className="text-[0.8125rem] text-silver">{g.day}</h4>
                      <ul className="mt-2 grid gap-2.5">
                        {g.ops.map((op) => (
                          <li key={op.title} className="flex items-start gap-3 text-[0.9375rem]">
                            <Icon name={decision === "saved" ? "check" : op.kind === "task" ? "tasks" : "calendar"} size={16} className="mt-1 shrink-0 text-silver" />
                            <div className={cn("min-w-0 flex-1 transition-opacity duration-500", decision === "rejected" && "line-through opacity-50")}>
                              <p>{op.title}</p>
                              <p className="flex flex-wrap items-center gap-x-2 text-[0.8125rem] text-silver">
                                {op.from && (<>{d.preview.due}<s className="fa:no-underline fa:opacity-60">{op.from}</s><Icon name="arrow" size={12} className="rtl:-scale-x-100" /></>)}
                                <span className={op.from && "text-platinum"}>{op.detail}</span>
                              </p>
                            </div>
                            <span className="mt-0.5 text-[0.8125rem] text-silver">{op.action}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  <footer className="flex flex-wrap items-center gap-x-4 gap-y-3.5 border-t border-rule px-5 py-4">
                    <p className="min-w-0 flex-1 basis-44 text-[0.8125rem] text-silver">{note}</p>
                    {decision === "draft" ? (
                      <div className="flex gap-2 max-sm:w-full max-sm:[&>button]:h-10 max-sm:[&>button]:flex-1">
                        <button type="button" className={btn("outline", "sm", "hover:bg-graphite")} onClick={() => setDecision("rejected")}>{d.preview.reject}</button>
                        <button type="button" className={btn("primary", "sm")} onClick={() => setDecision("saved")}>{d.preview.approve}</button>
                      </div>
                    ) : null}
                  </footer>
                </div>
              </Beat>
            </div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-4 text-[0.875rem] text-mist">
          <p>{d.demoLabel}</p>
          <button type="button" className={btn("ghost", "md", "-me-4 h-11")} onClick={replay}>
            <Icon name="replay" size={14} />
            {d.replay}
          </button>
        </div>
      </div>
    </section>
  );
}
