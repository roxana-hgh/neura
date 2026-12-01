import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { setDefaultOptions, type Locale } from "date-fns";
import { enUS, faIR } from "date-fns/locale";
import en from "@/i18n/locales/en";
import fa from "@/i18n/locales/fa";

export const LANGUAGES = [
  { value: "en", label: "English", nativeLabel: "English", dir: "ltr" },
  { value: "fa", label: "Persian", nativeLabel: "فارسی", dir: "rtl" },
] as const;

export type Language = (typeof LANGUAGES)[number]["value"];
export type Direction = "ltr" | "rtl";

export const DEFAULT_LANGUAGE: Language = "en";

const STORAGE_KEY = "language";

// date-fns' short Persian months are clipped ("دسامـ"); Persian uses the full name anyway
const faDates: Locale = {
  ...faIR,
  localize: {
    ...faIR.localize,
    month: (month, options) =>
      faIR.localize.month(month, { ...options, width: options?.width === "abbreviated" ? "wide" : options?.width }),
  },
};

export const DATE_LOCALES: Record<Language, Locale> = { en: enUS, fa: faDates };

export const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.some((l) => l.value === value);

export const getDirection = (language: string | undefined): Direction =>
  LANGUAGES.find((l) => l.value === language)?.dir ?? "ltr";

const readStoredLanguage = (): Language => {
  if (typeof window === "undefined") return DEFAULT_LANGUAGE;
  const stored = localStorage.getItem(STORAGE_KEY);
  return isLanguage(stored) ? stored : DEFAULT_LANGUAGE;
};

/** `<html lang dir>` drive the font (Vazirmatn for fa), logical CSS and the `rtl:` variant */
const applyLanguage = (language: Language) => {
  if (typeof document === "undefined") return;
  document.documentElement.lang = language;
  document.documentElement.dir = getDirection(language);
  localStorage.setItem(STORAGE_KEY, language);
  // every date-fns `format` shows month / day names in this language. weekStartsOn stays 0 as before
  // (faIR would make it Saturday); the user's week start is always passed explicitly.
  setDefaultOptions({ locale: DATE_LOCALES[language], weekStartsOn: 0 });
};

const initialLanguage = readStoredLanguage();
applyLanguage(initialLanguage);

// Resources are bundled, so init is synchronous and the first render is already translated
void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, fa: { translation: fa } },
  lng: initialLanguage,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES.map((l) => l.value),
  initAsync: false,
  interpolation: { escapeValue: false }, // React already escapes
  returnNull: false,
});

i18n.on("languageChanged", (language) => {
  if (isLanguage(language)) applyLanguage(language);
});

export const setLanguage = (language: Language) => i18n.changeLanguage(language);

/** The active language; use `useLanguage()` inside components so they re-render on change */
export const currentLanguage = (): Language =>
  isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : DEFAULT_LANGUAGE;

export default i18n;
