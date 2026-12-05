import { defineConfig } from "i18next-cli";

import { supportedLanguages } from "./src/domain/languages.ts";

export default defineConfig({
  locales: [...supportedLanguages],
  extract: {
    input: ["src/dashboard/**/*.{ts,tsx}"],
    ignore: ["src/dashboard/**/*.test.ts", "src/dashboard/vitest.config.ts"],
    output: "src/dashboard/locales/{{language}}/{{namespace}}.json",
    defaultNS: "translation",
    // The files keep the order of the screens, not the alphabet.
    sort: false,
    // Each locale keeps only the CLDR plural forms its grammar needs (for example
    // en: one/other, fr: one/many/other, pl: one/few/many/other, ja: base key).
    // src/dashboard/lib/locales.test.ts verifies parity across every locale.
    allPluralForms: false,
    // The last part of these keys is a value that the API returns or that the
    // state of a component holds, so the extractor cannot list them from the code.
    preservePatterns: [
      "languages.*",
      "status.reasons.*",
      "status.deliveries.*",
      "authentication.signIn.problems.*",
      "authentication.otp.problems.*",
      "authentication.recovery.problems.*",
      "authentication.security.problems.*",
      "setup.problems.*",
      "inbox.sections.*",
      "inbox.statuses.*",
      "inbox.reader.problems.*",
      "inbox.deliveries.outcomes.*",
      "inbox.deliveries.problems.*",
      "inbox.forms.statuses.*",
      "inbox.forms.redirect.refusals.*",
      "inbox.origins.refusals.*",
      "inbox.webhooks.refusals.*",
      "inbox.emails.refusals.*",
      "inbox.emails.customTemplates.fields.*",
      "inbox.emails.customTemplates.refusals.*",
      "inbox.connectors.refusals.*",
      "inbox.connectors.types.*",
      "inbox.members.roles.*",
      "inbox.members.emails.*",
      "inbox.members.problems.*",
      "invitation.as.*",
      "invitation.problems.*",
      "inbox.emails.statuses.*",
      "inbox.emails.resend.*",
      "recipientConfirmation.confirmed.*",
      "recipientConfirmation.invalid.*",
      "inbox.retention.outcomes.*",
      "verification.turnstileCauses.*",
      "verification.blockedScopes.*",
      "verification.failures.*",
    ],
  },
  status: {
    // Autonyms and technical terms that stay identical across languages.
    ignoreKeys: [
      ...supportedLanguages.map((language) => `languages.${language}`),
      "inbox.deliveries.webhook",
      "inbox.forms.honeypot.placeholder",
      "inbox.forms.autoReply.replyToPlaceholder",
      "inbox.forms.turnstile.title",
      "inbox.destinations.kinds.webhook",
      "inbox.list.export.csv",
      "inbox.list.export.jsonl",
    ],
  },
  lint: {
    // Lint the text of every element, including the components of the dashboard.
    acceptedTags: "all",
  },
});
