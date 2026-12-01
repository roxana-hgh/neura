import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import SettingsSection from "@/features/settings/components/SettingsSection";
import { useLanguage } from "@/hooks/useLanguage";
import { LANGUAGES } from "@/i18n/i18n";
import { cn } from "@/lib/utils";

const PERSIAN_FONT = { fontFamily: '"Vazirmatn Variable", sans-serif' };

/** Language of the UI on this device (stored in localStorage, like the theme). Persian also flips the layout to RTL. */
function LanguageSection() {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();

  return (
    <SettingsSection title={t("settings.language.title")} description={t("settings.language.description")}>
      <div role="radiogroup" aria-label={t("settings.language.label")} className="grid grid-cols-2 gap-3 sm:max-w-md">
        {LANGUAGES.map(({ value, label, nativeLabel, dir }) => {
          const selected = language === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              lang={value}
              onClick={() => !selected && setLanguage(value)}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-3 text-start transition-all",
                selected ? "border-primary ring-2 ring-primary/20" : "border-border hover:border-foreground/20",
              )}
            >
              <span className="min-w-0">
                {/* each name in its own script's font, whatever the current language */}
                <span dir={dir} className="block text-sm font-medium" style={value === "fa" ? PERSIAN_FONT : undefined}>
                  {nativeLabel}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {label} · {dir.toUpperCase()}
                </span>
              </span>
              {selected && (
                <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </SettingsSection>
  );
}

export default LanguageSection;
