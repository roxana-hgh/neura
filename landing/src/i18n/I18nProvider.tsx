import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import en, { type Dict } from "@/i18n/en";
import fa from "@/i18n/fa";

export type Lang = "en" | "fa";
const DICTS: Record<Lang, Dict> = { en, fa };
const STORAGE_KEY = "neura-landing-lang";

interface I18n {
  lang: Lang;
  t: Dict;
  isRtl: boolean;
  setLang: (lang: Lang) => void;
}

const Ctx = createContext<I18n | null>(null);

/** The prerendered HTML is English; the stored or ?lang= choice is applied right after hydration. */
export function I18nProvider({ children, initial = "en" }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(initial);

  useEffect(() => {
    const param = new URLSearchParams(location.search).get("lang");
    const stored = localStorage.getItem(STORAGE_KEY);
    const pick = param === "fa" || param === "en" ? param : stored === "fa" || stored === "en" ? stored : null;
    if (pick && pick !== lang) setLangState(pick);
    // run once on mount
  }, []);

  useEffect(() => {
    const t = DICTS[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
    document.title = t.meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", t.meta.description);
  }, [lang]);

  const setLang = (next: Lang) => {
    localStorage.setItem(STORAGE_KEY, next);
    setLangState(next);
  };

  return <Ctx.Provider value={{ lang, t: DICTS[lang], isRtl: lang === "fa", setLang }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n outside I18nProvider");
  return v;
}
