import { useI18n } from "@/i18n/I18nProvider";

export type ShotName =
  | "dashboard" | "tasks" | "calendar" | "habits" | "goals" | "notes"
  | "assistant" | "focus" | "brainstorms" | "reminders" | "search";

/** A real screenshot of the app, in the page's language (captured at 1440 x 900, 2x). */
export function Shot({ name, alt, priority = false, sizes = "(min-width: 75rem) 1120px, 92vw" }: {
  name: ShotName;
  alt: string;
  priority?: boolean;
  sizes?: string;
}) {
  const { lang } = useI18n();
  const base = `/screens/${lang}/${name}`;
  return (
    <img
      src={`${base}-1280.webp`}
      srcSet={`${base}-1280.webp 1280w, ${base}-2400.webp 2400w`}
      sizes={sizes}
      alt={alt}
      width={1440}
      height={900}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
    />
  );
}
