import { assert, it } from "@effect/vitest";

import { matchLanguageTag, negotiateAcceptLanguage } from "./languages.ts";

it("matches an exact regional language tag over a base language tag", () => {
  assert.strictEqual(matchLanguageTag("pt-BR", ["en", "pt", "pt-BR"]), "pt-BR");
  assert.strictEqual(matchLanguageTag("pt_br", ["en", "pt", "pt-BR"]), "pt-BR");
});

it("falls back to the base language tag when the region is not supported", () => {
  assert.strictEqual(matchLanguageTag("pt-PT", ["en", "pt", "pt-BR"]), "pt");
  assert.strictEqual(matchLanguageTag("fr-CA", ["en", "fr"]), "fr");
});

it("matches a regional supported language when the browser sends only the primary subtag or another region", () => {
  assert.strictEqual(matchLanguageTag("pt", ["en", "pt-BR"]), "pt-BR");
  assert.strictEqual(matchLanguageTag("pt-PT", ["en", "pt-BR"]), "pt-BR");
});

it("matches script-qualified tags by longest prefix", () => {
  assert.strictEqual(matchLanguageTag("zh-Hant-TW", ["en", "zh-Hans", "zh-Hant"]), "zh-Hant");
});

it("returns undefined for empty or unsupported language tags", () => {
  assert.strictEqual(matchLanguageTag("", ["en", "fr"]), undefined);
  assert.strictEqual(matchLanguageTag("de-DE", ["en", "fr"]), undefined);
});

it("negotiates regional tags in Accept-Language headers", () => {
  assert.strictEqual(
    negotiateAcceptLanguage("es-ES,pt-BR;q=0.9,en;q=0.8", ["en", "pt-BR"], "en"),
    "pt-BR",
  );
  assert.strictEqual(
    negotiateAcceptLanguage("pt-BR;q=0,pt;q=0.8,en;q=0.5", ["en", "pt", "pt-BR"], "en"),
    "pt",
  );
});
