import "i18next";
import type en from "@/i18n/locales/en";

// Typed keys: t("nav.tasks") autocompletes, an unknown key is a type error,
// and fa.ts must have exactly the shape of en.ts.
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof en };
    returnNull: false;
  }
}
