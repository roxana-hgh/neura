import { useI18n } from "@/i18n/I18nProvider";
import { appLink, CONTACT_EMAIL, LINKEDIN_URL } from "@/lib/config";
import { cn, CONTAINER, FOCUS_RING } from "@/lib/ui";
import { Icon } from "@/components/Icon";
import { Wordmark } from "@/components/Logo";

const LINK = cn("inline-block rounded py-1.5 text-[0.9375rem] text-silver no-underline transition-colors duration-300 hover:text-platinum max-md:py-2.5", FOCUS_RING);
const ACTION = "inline-flex min-h-11 items-center gap-2 text-[0.8125rem]";

export function Footer() {
  const { t, lang, setLang } = useI18n();
  const next = lang === "en" ? "fa" : "en";
  const columns = [
    {
      title: t.footer.product,
      links: [
        ["#how", t.nav.how],
        ["#connected", t.footer.capabilities],
        ["#control", t.footer.control],
        [appLink("/login"), t.nav.signIn],
      ],
    },
    {
      title: t.footer.company,
      links: [
        ["#product", t.footer.about],
        ["/privacy.html", t.footer.privacy],
        [`mailto:${CONTACT_EMAIL}`, t.footer.contact],
        [LINKEDIN_URL, "LinkedIn"],
      ],
    },
  ];
  return (
    <footer className="border-t border-rule">
      <div className={cn(CONTAINER, "flex flex-wrap justify-between gap-x-12 gap-y-12 pt-14 pb-16")}>
        <div>
          <a href="#top" className={cn("inline-block rounded-lg py-2 no-underline", FOCUS_RING)} aria-label={t.nav.home}><Wordmark /></a>
          <p className="mt-2 text-[0.9375rem] text-mist">{t.footer.tagline}</p>
        </div>
        <nav className="flex gap-16 sm:gap-24" aria-label={t.footer.label}>
          {columns.map((c) => (
            <div key={c.title}>
              <h2 className="mb-2 text-[0.9375rem] text-mist">{c.title}</h2>
              <ul>{c.links.map(([href, label]) => <li key={label}><a className={LINK} href={href}>{label}</a></li>)}</ul>
            </div>
          ))}
        </nav>
      </div>
      <div className={cn(CONTAINER, "flex items-center justify-between gap-4 pb-8 text-[0.8125rem] text-mist")}>
        <span dir="ltr">© {new Date().getFullYear()} Neura</span>
        <div className="flex items-center gap-5 sm:gap-7">
          <button type="button" className={cn(LINK, ACTION, "cursor-pointer")} onClick={() => setLang(next)} aria-label={t.nav.languageLabel}>
            <Icon name="languages" size={15} />
            <span lang={next} className={next === "fa" ? "font-fa" : "font-latin"}>{t.nav.language}</span>
          </button>
          <a className={cn(LINK, ACTION)} href="#top">
            <Icon name="arrowUp" size={15} />
            {t.footer.toTop}
          </a>
        </div>
      </div>
    </footer>
  );
}
