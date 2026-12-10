import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useI18n } from "@/i18n/I18nProvider";
import { appLink } from "@/lib/config";
import { Icon } from "@/components/Icon";
import { Wordmark } from "@/components/Logo";
import { btn, cn, CONTAINER, FOCUS_RING } from "@/lib/ui";

export function Nav() {
  const { t, lang, setLang } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const links = [
    ["#workflow", t.nav.workflow],
    ["#features", t.nav.features],
    ["#assistant", t.nav.assistant],
    ["#faq", t.nav.faq],
  ] as const;

  const toggleLang = () => setLang(lang === "en" ? "fa" : "en");

  return (
    <header
      className="nav-bar fixed inset-x-0 top-0 z-30 border-b border-transparent transition-[background-color,border-color,backdrop-filter] duration-[420ms] ease-out data-[scrolled=true]:border-rule data-[scrolled=true]:bg-scrim data-[scrolled=true]:backdrop-blur-[18px] data-[scrolled=true]:backdrop-saturate-[1.6]"
      data-scrolled={scrolled || open}
    >
      <div className={cn(CONTAINER, "flex h-16 items-center gap-6")}>
        <a href="#top" className={cn("rounded-[10px] no-underline", FOCUS_RING)} aria-label={t.nav.home}>
          <Wordmark />
        </a>

        <nav className="ms-4 hidden gap-1 md:flex" aria-label={t.nav.primary}>
          {links.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className={cn("rounded-full px-3 py-1.5 text-sm text-muted no-underline transition-colors duration-200 hover:bg-paper-2 hover:text-ink", FOCUS_RING)}
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-1.5">
          <button type="button" className={btn("ghost", "sm", "max-sm:size-8 max-sm:p-0")} onClick={toggleLang} aria-label={t.nav.languageLabel}>
            <Icon name="languages" size={15} />
            <span className="max-sm:hidden" lang={lang === "en" ? "fa" : "en"}>{t.nav.language}</span>
          </button>
          <a className={btn("ghost", "sm", "max-sm:hidden")} href={appLink("/login")}>{t.nav.signIn}</a>
          <a className={btn("primary", "sm")} href={appLink("/signup")}>{t.nav.getStarted}</a>
          <button
            type="button"
            className={btn("ghost", "icon", "md:hidden")}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.nav.closeMenu : t.nav.menu}
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name={open ? "x" : "menu"} size={18} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            className={cn(CONTAINER, "grid border-t border-rule pt-2 pb-5 md:hidden [&>a]:border-b [&>a]:border-rule [&>a]:py-3.5 [&>a]:text-[1.0625rem] [&>a]:no-underline [&>a:last-child]:border-0 [&>a:last-child]:text-muted")}
            aria-label={t.nav.primary}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ type: "spring", bounce: 0, duration: 0.35 }}
          >
            {links.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
            ))}
            <a href={appLink("/login")}>{t.nav.signIn}</a>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
