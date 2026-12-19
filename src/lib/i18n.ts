import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "../locales/en.json";
import es from "../locales/es.json";

export type Lang = "en" | "es";
const STORAGE_KEY = "phantom-lab:lang";

/** ?lang= wins (shareable links), then the last choice, then the browser's language. */
export function detectLang(search: string, stored: string | null, navigatorLang: string | undefined): Lang {
  const fromQuery = new URLSearchParams(search).get("lang");
  if (fromQuery === "en" || fromQuery === "es") return fromQuery;
  if (stored === "en" || stored === "es") return stored;
  return navigatorLang?.toLowerCase().startsWith("es") ? "es" : "en";
}

function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

const initial: Lang =
  typeof window !== "undefined" ? detectLang(window.location.search, readStored(), navigator.language) : "en";

i18n.use(initReactI18next).init({
  lng: initial,
  fallbackLng: "en",
  supportedLngs: ["en", "es"],
  interpolation: { escapeValue: false },
  resources: {
    en: { translation: en },
    es: { translation: es },
  },
});

// Keep <html lang> and the tab title in sync for screen readers and search engines.
const sync = (lng: string) => {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lng === "es" ? "es" : "en";
  document.title = i18n.t("app.doc_title");
};
sync(initial);
i18n.on("languageChanged", (lng) => {
  sync(lng);
  try {
    localStorage.setItem(STORAGE_KEY, lng);
  } catch {
    // Private mode: the choice just doesn't persist.
  }
});

export default i18n;
