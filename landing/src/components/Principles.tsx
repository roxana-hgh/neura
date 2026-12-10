import type { CSSProperties } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { cn, CONTAINER, REVEAL, SECTION_TITLE } from "@/lib/ui";

export function Principles() {
  const { t } = useI18n();
  return (
    <section className={cn(CONTAINER, "grid content-center py-(--section-gap-s) sm:min-h-svh")}>
      <h2 className={cn(SECTION_TITLE, REVEAL)}>{t.principles.title}</h2>
      <ul className="mt-14 grid grid-cols-1 gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {t.principles.items.map((p, i) => (
          <li key={p.title} className={cn(REVEAL, "border-t border-rule-2 pt-6")} style={{ "--d": i } as CSSProperties}>
            <span className="flex gap-1.5" aria-hidden="true">
              {p.keys.map((k) => (
                <kbd
                  key={k}
                  className="inline-grid h-8 min-w-8 place-items-center rounded-[9px] border border-b-2 border-rule-2 bg-paper-2 px-2 font-mono text-[0.8125rem] text-ink"
                >
                  {k}
                </kbd>
              ))}
            </span>
            <h3 className="mt-5.5 text-[1.0625rem] font-[560] tracking-[-0.01em]">{p.title}</h3>
            <p className="mt-2 text-[0.9375rem] text-muted">{p.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
