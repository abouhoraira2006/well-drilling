import { createI18n } from "vue-i18n";
import ar from "./locales/ar.json";
import en from "./locales/en.json";
import fr from "./locales/fr.json";

export type AppLocale = "ar" | "en" | "fr";

const STORAGE_KEY = "well_drilling_locale";

function getInitialLocale(): AppLocale {
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "ar" || saved === "en" || saved === "fr") {
      return saved;
    }
  }
  return "ar";
}

const initialLocale = getInitialLocale();

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale,
  fallbackLocale: "en",
  messages: { ar, en, fr },
});

export function applyDocumentDirection(locale: AppLocale) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
}

export function setAppLocale(locale: AppLocale) {
  (i18n.global.locale as { value: AppLocale }).value = locale;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, locale);
  }
  applyDocumentDirection(locale);
}

applyDocumentDirection(initialLocale);
