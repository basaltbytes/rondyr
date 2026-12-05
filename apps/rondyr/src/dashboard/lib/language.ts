import {
  defaultLanguage,
  matchSupportedLanguage,
  supportedLanguages,
  type Language,
} from "@rondyr/languages";

export const languages = supportedLanguages;

export type { Language };

/**
 * The language of the interface: the stored choice, else the first language of
 * the browser that the interface has, else English.
 */
export function chooseLanguage(
  stored: string | null,
  browserLanguages: readonly string[],
): Language {
  if (stored !== null) {
    const exact = languages.find((language) => language === stored);
    if (exact !== undefined) return exact;
  }
  for (const tag of browserLanguages) {
    const language = matchSupportedLanguage(tag);
    if (language !== undefined) return language;
  }
  return defaultLanguage;
}
