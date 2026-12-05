import { z } from "astro/zod";
import { expect, it } from "vitest";

import { fill, languageOf, matchLanguageTag, strings, supportedLanguages } from "./strings.ts";

interface StringTree {
  readonly [key: string]: string | StringTree;
}

const StringTree: z.ZodType<StringTree> = z.lazy(() =>
  z.record(z.string(), z.union([z.string(), StringTree])),
);

function flattenStrings(tree: StringTree, prefix = ""): Map<string, string> {
  const leaves = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix === "" ? key : `${prefix}.${key}`;
    const parsed = z.string().safeParse(value);
    if (parsed.success) {
      leaves.set(path, parsed.data);
    } else {
      for (const [childKey, childValue] of flattenStrings(StringTree.parse(value), path)) {
        leaves.set(childKey, childValue);
      }
    }
  }
  return leaves;
}

function placeholdersIn(text: string): ReadonlyArray<string> {
  return [...new Set([...text.matchAll(/\{(\w+)\}/gu)].map((match) => match[1] ?? ""))].toSorted();
}

it("matches exact regional language tags before base language tags", () => {
  expect(matchLanguageTag("pt-BR", ["en", "pt", "pt-BR"])).toBe("pt-BR");
  expect(matchLanguageTag("pt-PT", ["en", "pt", "pt-BR"])).toBe("pt");
  expect(matchLanguageTag("pt", ["en", "pt-BR"])).toBe("pt-BR");
  expect(matchLanguageTag("fr-CA", ["en", "fr"])).toBe("fr");
});

it("resolves html lang tags to a supported language or English", () => {
  expect(languageOf("fr")).toBe("fr");
  expect(languageOf("fr-CA")).toBe("fr");
  expect(languageOf("en-GB")).toBe("en");
  expect(languageOf("de-DE")).toBe("de");
  expect(languageOf("pt-BR")).toBe("pt-BR");
  expect(languageOf("pt")).toBe("pt-BR");
  expect(languageOf("ja-JP")).toBe("ja");
  expect(languageOf("ko-KR")).toBe("en");
  expect(languageOf("")).toBe("en");
});

it("replaces named placeholders and leaves unknown ones untouched", () => {
  expect(fill("Waiting: {pending}. Missing: {unknown}.", { pending: 3 })).toBe(
    "Waiting: 3. Missing: {unknown}.",
  );
});

it("keeps every locale non-empty with the same placeholders as English", () => {
  const english = flattenStrings(StringTree.parse(strings.en));
  for (const language of supportedLanguages) {
    const localized = flattenStrings(StringTree.parse(strings[language]));
    expect([...localized.keys()].toSorted()).toEqual([...english.keys()].toSorted());
    for (const [key, englishValue] of english) {
      const value = localized.get(key) ?? "";
      expect(value.trim(), `${language}.${key} must be non-empty`).not.toBe("");
      expect(placeholdersIn(value), `${language}.${key} placeholders`).toEqual(
        placeholdersIn(englishValue),
      );
    }
  }
});
