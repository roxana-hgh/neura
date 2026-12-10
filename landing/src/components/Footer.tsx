import { useI18n } from "@/i18n/I18nProvider";
import { appLink } from "@/lib/config";
import { cn, CONTAINER, FOCUS_RING } from "@/lib/ui";
import { Wordmark } from "@/components/Logo";

const LINK = cn("text-sm text-muted no-underline transition-colors duration-200 hover:text-ink rounded", FOCUS_RING);

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-rule">
      <div className={cn(CONTAINER, "flex flex-wrap justify-between gap-12 pt-14 pb-12")}>
        <div>
          <a href="#top" className={cn("rounded-[10px] no-underline", FOCUS_RING)} aria-label={t.nav.home}><Wordmark /></a>
          <p className="mt-3.5 text-sm text-muted">{t.footer.tagline}</p>
        </div>
        <div className="flex gap-12 sm:gap-20">
          <div className="grid content-start gap-2.5">
            <h3 className="mb-1 text-sm font-[520] text-ink">{t.footer.product}</h3>
            <a className={LINK} href="#features">{t.nav.features}</a>
            <a className={LINK} href="#workflow">{t.nav.workflow}</a>
            <a className={LINK} href="#assistant">{t.nav.assistant}</a>
          </div>
          <div className="grid content-start gap-2.5">
            <h3 className="mb-1 text-sm font-[520] text-ink">{t.footer.account}</h3>
            <a className={LINK} href={appLink("/signup")}>{t.footer.signUp}</a>
            <a className={LINK} href={appLink("/login")}>{t.nav.signIn}</a>
            <a className={LINK} href="#faq">{t.nav.faq}</a>
          </div>
        </div>
      </div>
      <div className={cn(CONTAINER, "flex justify-between gap-4 border-t border-rule pt-5 pb-8 text-[0.8125rem] text-muted")}>
        <span>© {new Date().getFullYear()} Neura</span>
        <a className={cn(LINK, "text-[0.8125rem]")} href="#top">{t.footer.toTop}</a>
      </div>
    </footer>
  );
}
