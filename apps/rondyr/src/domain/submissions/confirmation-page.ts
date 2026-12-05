import {
  defaultLanguage,
  negotiateAcceptLanguage,
  supportedLanguages,
  type Language,
} from "../languages.ts";
import { domainMessages } from "../locales/index.ts";

export type ConfirmationLanguage = Language;

/**
 * The text of the page that Rondyr shows after an HTML form post, when the form
 * has no success URL. The visitor reads it, so it follows the visitor's language.
 */
export function confirmationPageFor(language: ConfirmationLanguage) {
  return domainMessages[language].confirmationPage;
}

/**
 * The language of the confirmation page for an `Accept-Language` header: the
 * supported language that the visitor prefers, or English. A language with
 * `q=0` is refused, and the first of two equal preferences wins.
 */
export function confirmationLanguage(acceptLanguage: string | undefined): ConfirmationLanguage {
  return negotiateAcceptLanguage(acceptLanguage, supportedLanguages, defaultLanguage);
}
