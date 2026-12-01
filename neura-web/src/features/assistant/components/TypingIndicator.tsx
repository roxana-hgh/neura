import { useTranslation } from "react-i18next";
export function TypingIndicator() {
  const { t } = useTranslation();
  return (
    <div role="status" aria-live="polite" className="animate-in fade-in duration-300">
      <span className="text-shimmer text-[15px] leading-7">{t("assistant.thinking")}</span>
    </div>
  );
}
