import { useState, type CSSProperties, type ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import type { ModuleKey } from "@/i18n/en";
import { cn, CONTAINER, FOCUS_RING, LEAD, REVEAL, SECTION_TITLE } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import { Render } from "@/components/Render";

/** Down the left, then down the right. `at` = where its threads leave, in the 1200 x 640 drawing. */
const MODULES: { key: ModuleKey; side: "left" | "right"; y: number; offset: string }[] = [
  { key: "tasks", side: "left", y: 95, offset: "md:me-6" },
  { key: "projects", side: "left", y: 320, offset: "md:me-14" },
  { key: "notes", side: "left", y: 545, offset: "md:me-6" },
  { key: "calendar", side: "right", y: 95, offset: "md:ms-6" },
  { key: "goals", side: "right", y: 320, offset: "md:ms-14" },
  { key: "habits", side: "right", y: 545, offset: "md:ms-6" },
];

/** Four threads per module: apart at the fragment, together at the core. */
function threads(side: "left" | "right", y: number) {
  const mirror = (x: number) => (side === "left" ? x : 1200 - x);
  return [-15, -5, 5, 15].map((o) => {
    const [a, b, c, e] = [270, 420, 440, 560].map(mirror);
    return `M${a} ${y + o}C${b} ${y + o * 1.6} ${c} ${320 + o * 0.6} ${e} ${320 + o * 0.25 + (y - 320) * 0.04}`;
  });
}

/** A small piece of each page, as the app draws it. */
const DETAIL: Record<ModuleKey, ReactNode> = {
  tasks: <span className="size-4 rounded-[5px] border border-mist" />,
  calendar: <span className="h-9 w-[3px] rounded-full bg-silver" />,
  goals: null,
  habits: null,
  projects: null,
  notes: null,
};

export function Connected() {
  const { t } = useI18n();
  const [active, setActive] = useState<ModuleKey | null>(null);

  return (
    <section id="connected" className="pt-(--section-gap)">
      <div className={cn(CONTAINER, "text-center")}>
        <h2 className={cn(SECTION_TITLE, REVEAL)}>
          <span className="block text-mist">{t.connected.title[0]}</span>
          <span className="block">{t.connected.title[1]}</span>
        </h2>
        <p className={cn(LEAD, REVEAL, "mx-auto mt-6 text-balance")}>{t.connected.lead}</p>
      </div>

      {/* Drawn left to right in both languages, so the threads always meet their fragment. */}
      <div className={cn(CONTAINER, "relative mt-10 md:mt-16")} dir="ltr">
        <div className="relative grid grid-cols-2 gap-3 md:min-h-[640px] md:grid-cols-[minmax(0,330fr)_minmax(0,540fr)_minmax(0,330fr)] md:grid-rows-3 md:gap-0">
          <svg className="threads pointer-events-none absolute inset-0 size-full max-md:hidden" viewBox="0 0 1200 640" preserveAspectRatio="none" aria-hidden="true">
            {MODULES.map((m, i) =>
              threads(m.side, m.y).map((d, k) => (
                <path key={`${m.key}${k}`} className="thread" d={d} pathLength={1} data-on={active === m.key} style={{ "--t": `${i * 110 + k * 60}ms` } as CSSProperties} />
              )),
            )}
          </svg>

          <div className="relative col-span-2 flex flex-col items-center justify-center md:col-span-1 md:col-start-2 md:row-span-3 md:row-start-1">
            <div className="w-[min(70vw,300px)] md:w-[min(84%,440px)]" aria-hidden="true">
              <Render name="core" sizes="(min-width: 60rem) 440px, 300px" className="h-auto w-full" />
            </div>
            <p className="mt-2 mb-6 flex min-h-12 max-w-[22em] items-center text-center text-[0.9375rem] text-silver md:mb-0" aria-live="polite" dir="auto">
              {active ? t.connected.modules[active].why : t.connected.hint}
            </p>
          </div>

          {MODULES.map((m, i) => {
            const c = t.connected.modules[m.key];
            const on = active === m.key;
            return (
              <div
                key={m.key}
                className={cn(REVEAL, "flex items-center", m.side === "left" ? "md:col-start-1" : "md:col-start-3", ["md:row-start-1", "md:row-start-2", "md:row-start-3"][i % 3])}
                style={{ "--d": i } as CSSProperties}
              >
                <button
                  type="button"
                  dir="auto"
                  aria-pressed={on}
                  onClick={() => setActive(on ? null : m.key)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setActive(m.key)}
                  onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && setActive(m.key)}
                  className={cn(
                    "flex size-full cursor-pointer flex-col items-stretch justify-start rounded-[16px] border bg-panel p-4 text-start transition-[background-color,border-color] duration-500 md:h-auto md:p-5",
                    on ? "border-silver/50 bg-titanium" : "border-rule",
                    m.offset,
                    FOCUS_RING,
                  )}
                >
                  <span className="flex items-center gap-2 text-[0.8125rem] text-silver">
                    <Icon name={m.key} size={14} />
                    {c.name}
                  </span>
                  <span className="mt-3 flex items-center gap-3">
                    {DETAIL[m.key] && <span className="flex shrink-0 max-md:hidden">{DETAIL[m.key]}</span>}
                    <span className="min-w-0">
                      <span className="block text-[0.9375rem] leading-snug">{c.title}</span>
                      <span className="mt-0.5 block text-[0.8125rem] text-silver">{c.meta}</span>
                    </span>
                  </span>
                  {m.key === "goals" && (
                    <span className="mt-3 block h-1 overflow-hidden rounded-full bg-graphite"><span className="block h-full w-1/5 rounded-full bg-silver" /></span>
                  )}
                  {m.key === "habits" && (
                    <span className="mt-3 flex gap-1.5">
                      {[1, 1, 0, 1, 1, 1, 0].map((v, k) => <span key={k} className={cn("h-3.5 max-w-6 flex-1 rounded-[4px]", v ? "bg-silver" : "bg-graphite")} />)}
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <p className={cn(CONTAINER, REVEAL, "mt-8 text-center text-[0.9375rem] text-mist md:mt-12")}>{t.connected.also}</p>
    </section>
  );
}
