import { de } from "./locales/de.ts";
import { en, type Strings } from "./locales/en.ts";
import { es } from "./locales/es.ts";
import { fr } from "./locales/fr.ts";
import { it } from "./locales/it.ts";
import { ja } from "./locales/ja.ts";
import { nl } from "./locales/nl.ts";
import { pl } from "./locales/pl.ts";
import { ptBr } from "./locales/pt-br.ts";

export type { Strings };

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

export type Language = (typeof supportedLanguages)[number];

/**
 * Every text the plugin shows in the EmDash admin, indexed by language. The
 * admin page picks the language of the admin's `<html lang>`.
 */
export const strings = {
  en,
  fr,
  de,
  es,
  it,
  nl,
  "pt-BR": ptBr,
  pl,
  ja,
} as const satisfies Record<Language, Strings>;

/**
 * Match a BCP 47 language tag against a list of supported tags: longest prefix
 * match first (so `pt-BR` beats `pt`, and `fr-CA` falls back to `fr`), then
 * primary subtag fallback (so `pt` matches `pt-BR` when only `pt-BR` exists).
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

/** The supported language matching a `<html lang>` tag, or English. */
export function languageOf(tag: string): Language {
  return matchLanguageTag(tag, supportedLanguages) ?? "en";
}

/** Replace each `{name}` of a text with its value. */
export function fill(text: string, values: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/gu, (match, name: string) => {
    const value = values[name];
    return value === undefined ? match : String(value);
  });
}
