import { createInstance, type ResourceLanguage } from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";

import { defaultLanguage } from "@rondyr/languages";

import type en from "~/locales/en/translation.json";

import { formatsFor } from "./format.ts";
import { chooseLanguage } from "./language.ts";
import type { Language } from "./language.ts";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof en };
  }
}

const namespace = "translation";
const storageKey = "rondyr-language";

// Each locale JSON is code-split into its own chunk so the browser downloads
// only the active language. TypeScript requires one entry per supported language.
const localeLoaders = {
  en: () => import("~/locales/en/translation.json"),
  fr: () => import("~/locales/fr/translation.json"),
  de: () => import("~/locales/de/translation.json"),
  es: () => import("~/locales/es/translation.json"),
  it: () => import("~/locales/it/translation.json"),
  nl: () => import("~/locales/nl/translation.json"),
  "pt-BR": () => import("~/locales/pt-BR/translation.json"),
  pl: () => import("~/locales/pl/translation.json"),
  ja: () => import("~/locales/ja/translation.json"),
} satisfies Record<Language, () => Promise<{ readonly default: ResourceLanguage }>>;

const i18n = createInstance();
let selectionSequence = 0;

function storedLanguage() {
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

async function loadLocale(language: Language): Promise<ResourceLanguage> {
  const loaded = await localeLoaders[language]();
  return loaded.default;
}

/**
 * Load the initial language chunk and initialize i18next before the first paint,
 * so the page downloads only one language and never flashes another language first.
 */
export async function initI18n(): Promise<void> {
  let initial = chooseLanguage(storedLanguage(), window.navigator.languages);
  let catalog: ResourceLanguage;
  try {
    catalog = await loadLocale(initial);
  } catch {
    initial = defaultLanguage;
    catalog = await loadLocale(defaultLanguage);
  }
  await i18n.use(initReactI18next).init({
    lng: initial,
    fallbackLng: defaultLanguage,
    resources: { [initial]: { [namespace]: catalog } },
    initAsync: false,
    // React escapes the values that it renders.
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });
  document.documentElement.lang = initial;
  i18n.on("languageChanged", (language) => {
    document.documentElement.lang = language;
  });
}

/** Load a language chunk if needed, switch the interface to it, and remember the choice. */
export async function setLanguage(language: Language): Promise<void> {
  const sequence = ++selectionSequence;
  try {
    window.localStorage.setItem(storageKey, language);
  } catch {
    // Without storage the choice lasts until the page reloads.
  }
  if (!i18n.hasResourceBundle(language, namespace)) {
    const catalog = await loadLocale(language);
    if (sequence !== selectionSequence) return;
    i18n.addResourceBundle(language, namespace, catalog, true, true);
  }
  if (sequence !== selectionSequence) return;
  await i18n.changeLanguage(language);
}

/** The language that the interface shows. */
export function useLanguage(): Language {
  const { i18n: current } = useTranslation();
  return chooseLanguage(current.language, []);
}

/** The formats of dates and numbers for the language that the interface shows. */
export function useFormats() {
  return formatsFor(useLanguage());
}
