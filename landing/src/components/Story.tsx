import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { cn, CONTAINER, LEAD, REVEAL, SECTION_TITLE } from "@/lib/ui";

const SCREENS = ["today", "goal", "plan"] as const;

/** A real screen of the app in the page's language: sample data, colours turned to the page's greys. */
function Screen({ name, alt, className }: { name: (typeof SCREENS)[number]; alt: string; className?: string }) {
  const { lang } = useI18n();
  const base = `/screens/${lang}-${name}`;
  return (
    <img
      src={`${base}-960.webp`}
      srcSet={`${base}-960.webp 960w, ${base}-1920.webp 1920w`}
      sizes="(min-width: 85rem) 860px, (min-width: 60rem) 62vw, 92vw"
      width={1920}
      height={1080}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}

/**
 * Understand, Navigate, Act, each with the screen where it happens: Today, a goal with its tasks, a plan to approve.
 * On wide screens the frame stays in view and changes as each step passes; on phones each step has its own.
 */
export function Story() {
  const { t } = useI18n();
  const [active, setActive] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) setActive(items.current.indexOf(e.target as HTMLLIElement));
      }),
      { rootMargin: "-50% 0px -50% 0px" },
    );
    items.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section id="product" className="pt-(--section-gap)">
      <div className={cn(CONTAINER, "grid gap-8 md:grid-cols-12 md:items-end")}>
        <h2 className={cn(SECTION_TITLE, REVEAL, "md:col-span-8")}>
          <span className="block text-mist">{t.story.title[0]}</span>
          <span className="block">{t.story.title[1]}</span>
        </h2>
        <p className={cn(LEAD, REVEAL, "md:col-span-4")}>{t.story.lead}</p>
      </div>

      <div className={cn(CONTAINER, "mt-14 md:mt-10 md:grid md:grid-cols-[minmax(0,0.46fr)_minmax(0,1fr)] md:gap-14 lg:gap-16")}>
        <ol className="grid gap-16 md:gap-0">
          {t.story.steps.map((step, i) => (
            <li key={SCREENS[i]} ref={(el) => { items.current[i] = el; }} className="flex flex-col justify-center md:min-h-[72svh]">
              <div className={cn("transition-opacity duration-700", active !== i && "md:opacity-45")}>
                <h3 className="text-title font-[500] tracking-[-0.03em] fa:font-semibold fa:tracking-normal">{step.name}</h3>
                <p className="mt-3 max-w-[27em] text-lead text-silver">{step.body}</p>
              </div>
              <div className="mt-6 overflow-clip rounded-[12px] border border-rule-2 md:hidden">
                <Screen name={SCREENS[i]} alt={step.alt} className="h-auto w-full" />
              </div>
            </li>
          ))}
        </ol>

        <div className="max-md:hidden">
          <div className="sticky top-[calc(14svh+1.5rem)] flex h-[72svh] flex-col justify-center">
            <div className="relative aspect-video overflow-clip rounded-[16px] border border-rule-2 bg-panel">
              {SCREENS.map((name, i) => (
                <Screen
                  key={name}
                  name={name}
                  alt={active === i ? t.story.steps[i].alt : ""}
                  className={cn(
                    "absolute inset-0 size-full object-cover transition-[opacity,translate,scale] duration-[900ms] ease-out",
                    active === i ? "opacity-100" : cn("scale-[0.98] opacity-0", i < active ? "-translate-y-6" : "translate-y-6"),
                  )}
                />
              ))}
            </div>
            <p className="mt-3 text-[0.8125rem] text-mist">{t.story.note}</p>
          </div>
        </div>
      </div>
      <p className={cn(CONTAINER, "mt-4 text-[0.8125rem] text-mist md:hidden")}>{t.story.note}</p>
    </section>
  );
}
