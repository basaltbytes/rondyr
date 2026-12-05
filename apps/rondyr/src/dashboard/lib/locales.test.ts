import { assert, it } from "@effect/vitest";
import { Schema } from "effect";

import { supportedLanguages } from "@rondyr/languages";

interface TranslationTree {
  readonly [key: string]: string | TranslationTree;
}

const TranslationTree: Schema.Codec<TranslationTree> = Schema.Record(
  Schema.String,
  Schema.Union([Schema.String, Schema.suspend(() => TranslationTree)]),
);
const decodeTree = Schema.decodeUnknownSync(TranslationTree);
const isString = Schema.is(Schema.String);

const rawLocaleModules = import.meta.glob("~/locales/*/translation.json", {
  eager: true,
  import: "default",
});

const localeCatalogs = new Map<string, TranslationTree>();
for (const [path, module] of Object.entries(rawLocaleModules)) {
  const match = /\/locales\/([^/]+)\/translation\.json$/u.exec(path);
  if (match?.[1] !== undefined) {
    localeCatalogs.set(match[1], decodeTree(module));
  }
}

const pluralSuffixPattern = /^(.+)_(zero|one|two|few|many|other)$/u;
const placeholderPattern = /\{\{\s*([^},\s]+)(?:,[^}]*)?\}\}/gu;

function flattenLeaves(tree: TranslationTree, prefix = ""): Map<string, string> {
  const leaves = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix === "" ? key : `${prefix}.${key}`;
    if (isString(value)) {
      leaves.set(path, value);
    } else {
      for (const [childKey, childValue] of flattenLeaves(value, path)) {
        leaves.set(childKey, childValue);
      }
    }
  }
  return leaves;
}

function placeholdersIn(text: string): ReadonlyArray<string> {
  const names = new Set<string>();
  for (const match of text.matchAll(placeholderPattern)) {
    if (match[1] !== undefined) names.add(match[1]);
  }
  return [...names].toSorted();
}

interface ParsedCatalog {
  readonly leaves: Map<string, string>;
  readonly regularKeys: Set<string>;
  readonly pluralFamilies: Map<string, Set<string>>;
}

function parseCatalog(tree: TranslationTree): ParsedCatalog {
  const leaves = flattenLeaves(tree);
  const regularKeys = new Set<string>();
  const pluralFamilies = new Map<string, Set<string>>();

  for (const key of leaves.keys()) {
    const plural = pluralSuffixPattern.exec(key);
    if (plural?.[1] !== undefined && plural[2] !== undefined) {
      const forms = pluralFamilies.get(plural[1]) ?? new Set<string>();
      forms.add(plural[2]);
      pluralFamilies.set(plural[1], forms);
    } else {
      regularKeys.add(key);
    }
  }

  return { leaves, regularKeys, pluralFamilies };
}

function englishCatalog(): ParsedCatalog {
  const en = localeCatalogs.get("en");
  assert.isDefined(en, "English locale catalog must exist");
  return parseCatalog(en);
}

it("ships one translation catalog for every supported language and no orphans", () => {
  assert.deepEqual([...localeCatalogs.keys()].toSorted(), [...supportedLanguages].toSorted());
});

it("lists a non-empty label for every supported language in every locale", () => {
  for (const [locale, tree] of localeCatalogs) {
    const leaves = flattenLeaves(tree);
    for (const language of supportedLanguages) {
      const label = leaves.get(`languages.${language}`);
      assert.isTrue(
        label !== undefined && label.trim() !== "",
        `Locale "${locale}" is missing languages.${language}`,
      );
    }
  }
});

it("keeps every translation value non-empty across all locales", () => {
  for (const [locale, tree] of localeCatalogs) {
    const emptyKeys = [...flattenLeaves(tree)]
      .filter(([, value]) => value.trim() === "")
      .map(([key]) => key);
    assert.deepEqual(emptyKeys, [], `Locale "${locale}" has empty values`);
  }
});

it("matches English keys and each locale's CLDR plural categories", () => {
  const english = englishCatalog();

  for (const [locale, tree] of localeCatalogs) {
    const parsed = parseCatalog(tree);
    const cldrCategories = new Set(new Intl.PluralRules(locale).resolvedOptions().pluralCategories);
    const singlePluralForm = cldrCategories.size === 1 && cldrCategories.has("other");

    // Regular (non-plural) keys must match English, except single-form languages
    // (such as Japanese) which store plural families directly under the base key.
    const allowedBarePluralBases = singlePluralForm
      ? new Set(english.pluralFamilies.keys())
      : new Set<string>();

    const missingRegular = [...english.regularKeys].filter((key) => !parsed.regularKeys.has(key));
    const extraRegular = [...parsed.regularKeys].filter(
      (key) => !english.regularKeys.has(key) && !allowedBarePluralBases.has(key),
    );
    assert.deepEqual(missingRegular, [], `Locale "${locale}" is missing regular keys`);
    assert.deepEqual(extraRegular, [], `Locale "${locale}" has extra regular keys`);

    // Every English plural family must have the exact CLDR forms for this locale.
    const pluralProblems: Array<string> = [];
    for (const [base, englishForms] of english.pluralFamilies) {
      const actualForms = parsed.pluralFamilies.get(base) ?? new Set<string>();
      const hasZeroOverride = englishForms.has("zero");

      if (singlePluralForm) {
        const hasBase = parsed.regularKeys.has(base);
        const hasOther = actualForms.has("other");
        if (!hasBase && !hasOther) pluralProblems.push(`missing ${base} (or ${base}_other)`);
        if (hasZeroOverride && !actualForms.has("zero"))
          pluralProblems.push(`missing ${base}_zero`);
        for (const form of actualForms) {
          if (form !== "other" && !(form === "zero" && hasZeroOverride)) {
            pluralProblems.push(`unexpected ${base}_${form}`);
          }
        }
      } else {
        const expected = new Set<string>(cldrCategories);
        if (hasZeroOverride) expected.add("zero");
        for (const form of expected) {
          if (!actualForms.has(form)) pluralProblems.push(`missing ${base}_${form}`);
        }
        for (const form of actualForms) {
          if (!expected.has(form)) pluralProblems.push(`unexpected ${base}_${form}`);
        }
      }
    }

    for (const base of parsed.pluralFamilies.keys()) {
      if (!english.pluralFamilies.has(base)) {
        pluralProblems.push(`unexpected plural family ${base}`);
      }
    }

    assert.deepEqual(pluralProblems, [], `Locale "${locale}" has plural key mismatches`);
  }
});

it("preserves interpolation placeholder names across all locales", () => {
  const english = englishCatalog();

  for (const [locale, tree] of localeCatalogs) {
    if (locale === "en") continue;
    const parsed = parseCatalog(tree);
    const mismatches: Array<string> = [];

    for (const key of english.regularKeys) {
      const expected = placeholdersIn(english.leaves.get(key) ?? "");
      const actual = placeholdersIn(parsed.leaves.get(key) ?? "");
      if (expected.join(",") !== actual.join(",")) {
        mismatches.push(`${key}: expected [${expected.join(", ")}], got [${actual.join(", ")}]`);
      }
    }

    for (const [base, englishForms] of english.pluralFamilies) {
      const allowedPlaceholders = new Set<string>();
      for (const form of englishForms) {
        for (const name of placeholdersIn(english.leaves.get(`${base}_${form}`) ?? "")) {
          allowedPlaceholders.add(name);
        }
      }

      const candidateKeys = [
        ...(parsed.regularKeys.has(base) ? [base] : []),
        ...[...(parsed.pluralFamilies.get(base) ?? [])].map((form) => `${base}_${form}`),
      ];
      for (const key of candidateKeys) {
        const unknown = placeholdersIn(parsed.leaves.get(key) ?? "").filter(
          (name) => !allowedPlaceholders.has(name),
        );
        if (unknown.length > 0) {
          mismatches.push(`${key}: unknown placeholder(s) [${unknown.join(", ")}]`);
        }
      }
    }

    assert.deepEqual(mismatches, [], `Locale "${locale}" has placeholder mismatches`);
  }
});
