import {
  emailParagraph,
  renderEmailLayout,
  type RenderedEmail,
} from "../deliveries/email-layout.ts";
import type { EmailLanguage } from "../deliveries/email.ts";
import { domainMessages, formatUtcDate } from "../locales/index.ts";

// The invitation email has fixed text and the link only: no organization name, no
// inviter, nothing that a member typed. A compromised account cannot use it to
// carry its own words to an address.

/** The HTML and plain text email that carries an invitation link. */
export function invitationEmail(
  link: string,
  expiresAt: number,
  language: EmailLanguage,
): RenderedEmail {
  const words = domainMessages[language].invitationEmail;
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
