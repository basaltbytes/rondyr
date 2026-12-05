import { Schema } from "effect";

import { domainMessages, formatUtcDate } from "../locales/index.ts";
import { emailParagraph, renderEmailLayout, type RenderedEmail } from "./email-layout.ts";
import type { EmailLanguage } from "./email.ts";

/** A confirmation link stays valid for seven days. */
export const confirmationLifetimeMillis = 7 * 24 * 60 * 60 * 1000;

/**
 * Rondyr sends an address at most this many confirmation emails per UTC day,
 * across every organization, so that nobody can use it to flood a mailbox.
 */
export const confirmationEmailsPerDay = 3;

/** The address whose confirmation email to send again. */
export const ResendConfirmation = Schema.Struct({
  address: Schema.String.check(Schema.isMaxLength(512)),
});

/** 32 random bytes in base64url, the secret of a confirmation link. */
export const ConfirmationToken = Schema.RedactedFromValue(
  Schema.String.check(Schema.isPattern(/^[A-Za-z0-9_-]{43}$/u)),
);

export const ConfirmRecipient = Schema.Struct({ token: ConfirmationToken });

export const ConfirmationRequestError = Schema.Union([
  Schema.Struct({ error: Schema.Literal("confirmation-invalid") }),
  Schema.Struct({ error: Schema.Literal("recipient-confirmed") }),
  Schema.Struct({ error: Schema.Literal("confirmation-limit") }),
  Schema.Struct({ error: Schema.Literal("email-provider-missing") }),
]);

// The confirmation email has fixed text and the link only: no organization, no
// form, nothing that a member typed, so nobody can use it to carry a message.

/** The HTML and plain text email that asks the owner of an address to confirm it. */
export function confirmationEmail(
  link: string,
  expiresAt: number,
  language: EmailLanguage,
): RenderedEmail {
  const words = domainMessages[language].recipientConfirmationEmail;
  const open = words.open(formatUtcDate(expiresAt, language, "short"));
  const text = [words.greeting, words.intro, `${open}\n${link}`, words.ignore];
  const html = renderEmailLayout({
    language,
    title: words.title,
    bodyHtml: [
      emailParagraph(words.greeting),
      emailParagraph(words.intro),
      emailParagraph(open),
      emailParagraph(words.ignore),
    ],
    action: { label: words.action, url: link },
    reason: words.reason,
  });
  return { subject: words.subject, html, text: `${text.join("\n\n")}\n` };
}
