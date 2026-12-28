import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useI18n } from "@/i18n/I18nProvider";
import { appLink } from "@/lib/config";
import { Icon } from "@/components/Icon";
import { Wordmark } from "@/components/Logo";
import { btn, cn, CONTAINER, FOCUS_RING } from "@/lib/ui";

export function Nav() {
  const { t } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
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
    ["#product", t.nav.product],
    ["#how", t.nav.how],
  ] as const;

  return (
    <header
      className={cn(
        "nav-bar fixed inset-x-0 top-0 z-30 border-b border-transparent transition-[background-color,border-color] duration-500 ease-out",
        "data-[scrolled=true]:border-rule data-[scrolled=true]:bg-obsidian/80 data-[scrolled=true]:backdrop-blur-xl",
        open && "bg-obsidian! backdrop-blur-none!",
      )}
      data-scrolled={scrolled || open}
    >
      <div className={cn(CONTAINER, "flex h-18 items-center gap-6")}>
        <a href="#top" className={cn("-my-2 rounded-lg py-2 no-underline", FOCUS_RING)} aria-label={t.nav.home}>
          <Wordmark />
        </a>

        <nav className="ms-8 hidden gap-1 md:flex" aria-label={t.nav.primary}>
          {links.map(([href, label]) => (
            <a key={href} href={href} className={cn("rounded-lg px-3.5 py-2.5 text-[0.875rem] text-silver no-underline transition-colors duration-300 hover:text-platinum", FOCUS_RING)}>
              {label}
            </a>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-1">
          <a className={btn("ghost", "sm", "me-2 max-md:hidden")} href={appLink("/login")}>{t.nav.signIn}</a>
          <a className={btn("primary", "sm", "max-md:h-9")} href={appLink("/signup")}>{t.nav.getStarted}</a>
          <button
            type="button"
            className={btn("ghost", "icon", "-me-3 md:hidden")}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.nav.closeMenu : t.nav.menu}
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name={open ? "x" : "menu"} size={20} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            className={cn(CONTAINER, "flex h-[calc(100svh-4.5rem)] flex-col pt-6 pb-10 md:hidden")}
            aria-label={t.nav.primary}
            initial={{ opacity: 0, y: reduce ? 0 : -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : -10 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            {links.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setOpen(false)} className={cn("border-b border-rule py-5 text-title tracking-[-0.03em] text-platinum no-underline fa:tracking-normal", FOCUS_RING)}>
                {label}
              </a>
            ))}
            <a href={appLink("/login")} className={btn("outline", "lg", "mt-auto w-full")}>{t.nav.signIn}</a>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
