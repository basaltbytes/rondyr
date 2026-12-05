import { intlLocales, type Language } from "../languages.ts";
import { de } from "./de.ts";
import { en, type DomainMessages } from "./en.ts";
import { es } from "./es.ts";
import { fr } from "./fr.ts";
import { it } from "./it.ts";
import { ja } from "./ja.ts";
import { nl } from "./nl.ts";
import { pl } from "./pl.ts";
import { ptBr } from "./pt-br.ts";

export type { DomainMessages };

/** All domain translations indexed by supported language. */
export const domainMessages = {
  en,
  fr,
  de,
  es,
  it,
  nl,
  "pt-BR": ptBr,
  pl,
  ja,
} as const satisfies Record<Language, DomainMessages>;

type UtcTimeStyle = "short" | "long";

const utcDateFormatters = new Map<string, Intl.DateTimeFormat>();

/** Lazily created UTC date formatter for a supported language and time style. */
export function formatUtcDate(
  timestamp: number,
  language: Language,
  timeStyle: UtcTimeStyle,
): string {
  const key = `${language}:${timeStyle}`;
  let formatter = utcDateFormatters.get(key);
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(intlLocales[language], {
      dateStyle: "long",
      timeStyle,
      timeZone: "UTC",
    });
    utcDateFormatters.set(key, formatter);
  }
  return formatter.format(timestamp);
}
