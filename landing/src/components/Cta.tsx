import { useI18n } from "@/i18n/I18nProvider";
import { appLink } from "@/lib/config";
import { btn, cn, CONTAINER, LEAD, REVEAL } from "@/lib/ui";
import { Render } from "@/components/Render";

export function Cta() {
  const { t } = useI18n();
  return (
    <section className="relative isolate mt-(--section-gap) overflow-clip">
      <div className={cn(CONTAINER, "relative z-10 grid justify-items-center pt-10 text-center md:pt-16")}>
        <h2 className={cn(REVEAL, "max-w-[11em] text-display font-[430] tracking-display text-balance fa:font-semibold fa:leading-[1.35] fa:tracking-normal")}>{t.cta.title}</h2>
        <p className={cn(LEAD, REVEAL, "mt-6 text-balance")}>{t.cta.sub}</p>
        <a className={cn(btn("primary", "lg"), "mt-9")} href={appLink("/signup")}>{t.cta.primary}</a>
      </div>
      <div className={cn(REVEAL, "relative -z-10 -mt-6 h-[300px] sm:h-[420px] md:-mt-24 md:h-[600px]")} aria-hidden="true">
        <Render name="cta" sizes="(min-width: 60rem) max(100vw, 1400px), 980px" className="size-full object-cover object-center" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-obsidian to-transparent" />
      </div>
    </section>
  );
}
