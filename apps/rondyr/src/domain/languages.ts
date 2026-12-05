import { Schema } from "effect";

/**
 * The languages supported across Rondyr: dashboard, emails, and confirmation page.
 * Adding a language here makes TypeScript require its domain copy, formatter locale,
 * and dashboard lazy loader, and makes the EmDash plugin contract test require parity.
 */
export const supportedLanguages = [
  "en",
  "fr",
  "de",
  "es",
  "it",
  "nl",
  "pt-BR",
  "pl",
  "ja",
] as const;

export const Language = Schema.Literals(supportedLanguages);

export type Language = typeof Language.Type;

/** The fallback language when no supported preference is available. */
export const defaultLanguage: Language = "en";

/** The BCP 47 locale tag used for `Intl` date and number formatting in each language. */
export const intlLocales = {
  en: "en-GB",
  fr: "fr-FR",
  de: "de-DE",
  es: "es-ES",
  it: "it-IT",
  nl: "nl-NL",
  "pt-BR": "pt-BR",
  pl: "pl-PL",
  ja: "ja-JP",
} as const satisfies Record<Language, string>;

/**
 * Match a BCP 47 language tag (such as `pt-BR`, `fr-CA`, or `zh_Hant_TW`) against a
 * list of supported tags. Prefers the longest exact prefix match (so `pt-BR` beats
 * `pt` when both exist, and `pt-PT` falls back to `pt`), then falls back to matching
 * the primary language subtag (so `pt` or `pt-PT` matches `pt-BR` when only `pt-BR`
 * is supported).
 */
export function matchLanguageTag<L extends string>(
  tag: string,
  supported: ReadonlyArray<L>,
): L | undefined {
  const normalized = tag.trim().replaceAll("_", "-").toLowerCase();
  if (normalized === "") return undefined;

  const byLower = new Map<string, L>();
  for (const candidate of supported) {
    byLower.set(candidate.toLowerCase(), candidate);
  }

  const subtags = normalized.split("-").filter((part) => part !== "");
  for (let length = subtags.length; length >= 1; length -= 1) {
    const match = byLower.get(subtags.slice(0, length).join("-"));
    if (match !== undefined) return match;
  }

  const primary = subtags[0];
  if (primary === undefined) return undefined;
  return supported.find((candidate) => candidate.toLowerCase().split("-", 1)[0] === primary);
}

/** Match a BCP 47 language tag against Rondyr's supported languages. */
export function matchSupportedLanguage(tag: string): Language | undefined {
  return matchLanguageTag(tag, supportedLanguages);
}

/**
 * Pick the best supported language from an HTTP `Accept-Language` header, or
 * `defaultLanguage`. A language with `q=0` is refused, invalid qualities are
 * ignored, and the first of two equal preferences wins.
 */
export function negotiateAcceptLanguage<L extends string>(
  acceptLanguage: string | undefined,
  supported: ReadonlyArray<L>,
  fallback: L,
): L {
  const preferences = (acceptLanguage ?? "")
    .split(",")
    .map((range) => {
      const [tag = "", ...parameters] = range.split(";").map((part) => part.trim());
      const quality = parameters.find((parameter) => parameter.startsWith("q="))?.slice(2);
      const weight = quality === undefined ? 1 : Number(quality);
      return { tag, weight };
    })
    .filter(({ weight }) => weight > 0)
    // Array.prototype.sort is stable, so equal weights keep the order of the header.
    .toSorted((a, b) => b.weight - a.weight);

  for (const { tag } of preferences) {
    const matched = matchLanguageTag(tag, supported);
    if (matched !== undefined) return matched;
  }
  return fallback;
}
