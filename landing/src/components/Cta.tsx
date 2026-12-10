import { useI18n } from "@/i18n/I18nProvider";
import { appLink } from "@/lib/config";
import { btn, cn, CONTAINER, LEAD, REVEAL } from "@/lib/ui";
import { LogoTile } from "@/components/Logo";

export function Cta() {
  const { t } = useI18n();
  return (
    <section className="relative isolate overflow-clip py-(--section-gap-l) text-center">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(40%_55%_at_50%_45%,color-mix(in_oklab,var(--color-ink)_8%,transparent),transparent_70%)]"
        aria-hidden="true"
      />
      <div className={cn(CONTAINER, "grid justify-items-center")}>
        <span className={REVEAL} aria-hidden="true">
          <LogoTile className="size-18 rounded-[20px]" size={34} />
        </span>
        <h2 className={cn(REVEAL, "mt-8 max-w-[13em] text-section font-[580] tracking-display fa:font-bold fa:leading-[1.35] fa:tracking-normal")}>
          {t.cta.title}
        </h2>
        <p className={cn(LEAD, REVEAL, "mt-4.5")}>{t.cta.sub}</p>
        <div className={cn(REVEAL, "mt-8 flex flex-wrap justify-center gap-3 max-sm:[&>a]:flex-auto")}>
          <a className={btn("primary", "lg")} href={appLink("/signup")}>{t.cta.primary}</a>
          <a className={btn("outline", "lg")} href={appLink("/login")}>{t.cta.secondary}</a>
        </div>
      </div>
    </section>
  );
}
