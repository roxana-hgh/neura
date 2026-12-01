import { useTranslation } from "react-i18next";
import { DATE_LOCALES, DEFAULT_LANGUAGE, getDirection, isLanguage, setLanguage, type Language } from "@/i18n/i18n";

/** Active language + text direction + date-fns locale; re-renders when the language changes */
export function useLanguage() {
  const { i18n } = useTranslation();
  const language: Language = isLanguage(i18n.resolvedLanguage) ? i18n.resolvedLanguage : DEFAULT_LANGUAGE;

  return {
    language,
    dir: getDirection(language),
    isRtl: getDirection(language) === "rtl",
    dateLocale: DATE_LOCALES[language],
    setLanguage,
  };
}
