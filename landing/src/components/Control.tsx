import type { CSSProperties, ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { cn, CONTAINER, REVEAL, SECTION_TITLE } from "@/lib/ui";
import { Icon } from "@/components/Icon";

/** The look of an app button, not a control: these cards are pictures of the three approval levels. */
function Pill({ children, solid }: { children: ReactNode; solid?: boolean }) {
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[0.75rem]", solid ? "bg-platinum font-[520] text-obsidian" : "border border-rule-2 text-silver")}>
      {children}
    </span>
  );
}

/** What runs at once, what is drafted and what needs a yes: the rules in neura-api's assistant.operations.ts. */
export function Control() {
  const { t } = useI18n();
  const c = t.control;
  const outcome = [
    <div className="flex flex-wrap items-center justify-between gap-3" key="run">
      <p className="flex items-center gap-3 text-[0.9375rem]"><Icon name="check" className="shrink-0 text-silver" />{c.result}</p>
      <Pill><Icon name="undo" size={13} />{c.undo}</Pill>
    </div>,
    <div key="draft">
      <p className="flex items-center gap-3 text-[0.9375rem]"><Icon name="tasks" className="shrink-0 text-silver" />{c.draftTitle}</p>
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.8125rem] text-silver">{c.draftNote}</p>
        <div className="flex gap-2"><Pill>{c.reject}</Pill><Pill solid>{c.approve}</Pill></div>
      </div>
    </div>,
    <div key="delete">
      <p className="flex items-center gap-3 text-[0.9375rem]"><Icon name="trash" className="shrink-0 text-silver" />{c.deleteTitle}</p>
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.8125rem] text-silver">{c.deleteNote}</p>
        <div className="flex gap-2"><Pill>{c.reject}</Pill><Pill solid>{c.deleteAction}</Pill></div>
      </div>
    </div>,
  ];

  return (
    <section id="control" className="pt-(--section-gap)">
      <div className={cn(CONTAINER, "grid gap-14 md:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] md:gap-20")}>
        <div className="flex flex-col justify-between gap-12">
          <h2 className={cn(SECTION_TITLE, REVEAL)}>
            <span className="block text-mist">{c.title[0]}</span>
            <span className="block">{c.title[1]}</span>
          </h2>
          <ul className={cn(REVEAL, "border-b border-rule")}>
            {c.points.map((p) => (
              <li key={p.title} className="grid gap-1 border-t border-rule py-5 sm:grid-cols-2 sm:gap-8">
                <h3 className="text-[1.0625rem] font-[520]">{p.title}</h3>
                <p className="text-[0.9375rem] text-silver">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>

        <ol className="grid content-end gap-9">
          {c.levels.map((l, i) => (
            <li key={i} className={REVEAL} style={{ "--d": i } as CSSProperties}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-[0.9375rem]">
                <h3 className="font-[520]">{l.name}</h3>
                <p className="text-silver">{l.rule}</p>
              </div>
              <div className={cn("mt-3 rounded-[16px] border p-5", ["border-rule bg-panel", "border-rule bg-titanium", "border-silver/40 bg-titanium"][i])}>
                <p className="mb-4 border-b border-rule pb-4 text-[0.9375rem] text-silver">{l.said}</p>
                {outcome[i]}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
