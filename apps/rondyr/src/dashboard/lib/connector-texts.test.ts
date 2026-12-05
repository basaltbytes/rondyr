import { assert, it } from "@effect/vitest";
import { Schema } from "effect";

import { connectors } from "@rondyr/deliveries/connectors/catalog";
import { supportedLanguages } from "@rondyr/languages";

// The dashboard reads the texts of a setting by the name that the connector
// gives it, so the type check of the locale files cannot tell that one is missing.
const Texts = Schema.Record(
  Schema.String,
  Schema.Struct({
    about: Schema.String.check(Schema.isMinLength(1)),
    fields: Schema.Record(
      Schema.String,
      Schema.Struct({
        label: Schema.String.check(Schema.isMinLength(1)),
        hint: Schema.String.check(Schema.isMinLength(1)),
      }),
    ),
  }),
);
const LocaleWithConnectors = Schema.Struct({
  inbox: Schema.Struct({
    connectors: Schema.Struct({
      types: Texts,
    }),
  }),
});
const readLocale = Schema.decodeUnknownSync(LocaleWithConnectors);

const localeModules = import.meta.glob("~/locales/*/translation.json", {
  eager: true,
  import: "default",
});

/** The settings of the catalog, as `type.name`, that have no label and help in `types`. */
function settingsWithoutTexts(types: typeof Texts.Type) {
  return connectors.flatMap((connector) =>
    connector.fields
      .filter(({ name }) => types[connector.type]?.fields[name] === undefined)
      .map(({ name }) => `${connector.type}.${name}`),
  );
}

it("has a label and help for every setting of every connector in every supported locale", () => {
  for (const language of supportedLanguages) {
    const entry = Object.entries(localeModules).find(([path]) =>
      path.endsWith(`/locales/${language}/translation.json`),
    );
    assert.isDefined(entry, `Missing locale catalog for "${language}"`);
    const decoded = readLocale(entry[1]);
    assert.deepEqual(
      settingsWithoutTexts(decoded.inbox.connectors.types),
      [],
      `Locale "${language}" is missing connector setting texts`,
    );
  }
});
