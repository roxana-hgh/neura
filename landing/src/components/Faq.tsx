import { useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { cn, CONTAINER, FOCUS_RING, REVEAL, SECTION_TITLE } from "@/lib/ui";
import { Icon } from "@/components/Icon";

/** Answers render open in the static HTML; the `js` class collapses the closed ones. */
export function Faq() {
  const { t } = useI18n();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section
      className={cn(CONTAINER, "grid grid-cols-[minmax(0,1fr)] gap-9 pt-(--section-gap-s) pb-(--section-gap) md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-16")}
      id="faq"
    >
      <h2 className={cn(SECTION_TITLE, REVEAL, "self-start md:sticky md:top-30")}>{t.faq.title}</h2>
      <div>
        {t.faq.items.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={f.q} className="group border-b border-rule first:border-t" data-open={isOpen}>
              <h3>
                <button
                  type="button"
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-6 rounded-lg py-6 text-start text-lg font-[520] tracking-[-0.01em] text-ink",
                    FOCUS_RING,
                  )}
                  id={`faq-q-${i}`}
                  aria-expanded={isOpen}
                  aria-controls={`faq-a-${i}`}
                  onClick={() => setOpen(isOpen ? null : i)}
                >
                  <span>{f.q}</span>
                  <span
                    className={cn(
                      "flex-none text-muted transition-[rotate,color] duration-[420ms] ease-out group-hover:text-ink",
                      isOpen && "rotate-45 text-ink",
                    )}
                  >
                    <Icon name="plus" size={16} />
                  </span>
                </button>
              </h3>
              <div
                className={cn(isOpen ? "js:animate-answer" : "js:hidden")}
                id={`faq-a-${i}`}
                role="region"
                aria-labelledby={`faq-q-${i}`}
              >
                <p className="max-w-[58ch] pb-6 text-ink-2">{f.a}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
