import { Option, Result, Schema } from "effect";

import type { SubmissionFields } from "../submissions/submission-fields.ts";
import type { DeliveredSubmission, DeliveryId } from "./delivery.ts";
import { emailFields, emailMeta, emailParagraph, renderEmailLayout } from "./email-layout.ts";
import {
  finalizeSubject,
  formatUtcTimestamp,
  multiline,
  oneLine,
  parseEmailTemplate,
  renderAdminTemplate,
} from "./email-template.ts";
import { EmailAddress, type EmailLanguage } from "./email.ts";

// The HTML and plain text email sent for an accepted submission, in the language of
// its destination. A new language only adds an entry to `copy`.

export interface EmailContent {
  /** Built from the form name only, never from the submission fields. */
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  /** The `email` field of the submission, when it is a single valid address. */
  readonly replyTo: Option.Option<EmailAddress>;
}

/** Optional custom plain-text templates configured on an admin email destination. */
export interface AdminEmailTemplates {
  readonly subjectTemplate: string | null;
  readonly bodyTemplate: string | null;
}

/** Rendered admin notification email. When `bodyTemplate` is set, `html` is omitted (plain text only). */
export interface CustomEmailContent {
  readonly subject: string;
  readonly html?: string;
  readonly text: string;
  readonly replyTo: Option.Option<EmailAddress>;
}

export interface DeliveredEmail {
  readonly deliveryId: DeliveryId;
  readonly submission: typeof DeliveredSubmission.Type;
  readonly fields: typeof SubmissionFields.Type;
}

// French puts a space before a colon, English does not.
const copy = {
  en: {
    colon: ":",
    empty: "(empty)",
    subject: "New message",
    intro: (form: string) => `New message received through the form “${form}”.`,
    form: "Form",
    received: "Received",
    deliveryId: "Delivery ID",
    duplicates:
      "Rondyr may send the same delivery twice. Two messages with the same delivery ID are duplicates.",
    testSubject: "Test message",
    testIntro: (form: string) =>
      `Test message sent from the Rondyr dashboard for the form “${form}”.`,
    testNote:
      "No visitor sent this message. It checks that the emails of this form reach these recipients.",
    sent: "Sent",
    testId: "Test ID",
  },
  fr: {
    colon: " :",
    empty: "(vide)",
    subject: "Nouveau message",
    intro: (form: string) => `Nouveau message reçu par le formulaire « ${form} ».`,
    form: "Formulaire",
    received: "Reçu le",
    deliveryId: "Identifiant de livraison",
    duplicates:
      "Rondyr peut envoyer deux fois la même livraison. Deux messages qui portent le même identifiant de livraison sont des doublons.",
    testSubject: "Message d’essai",
    testIntro: (form: string) =>
      `Message d’essai envoyé depuis le dashboard Rondyr pour le formulaire « ${form} ».`,
    testNote:
      "Aucun visiteur n’a envoyé ce message. Il vérifie que les e-mails de ce formulaire arrivent à ces destinataires.",
    sent: "Envoyé le",
    testId: "Identifiant d’essai",
  },
} as const;

const isAddress = Schema.is(EmailAddress);

function subjectFor(prefix: string, colon: string, formName: string) {
  const name = oneLine(formName);
  const subject = name === "" ? prefix : `${prefix}${colon} ${name}`;
  return finalizeSubject(subject);
}

/**
 * The subject, the plain text body and the reply address of the email for one
 * delivery, written in `language`. When custom templates are provided, a custom
 * `bodyTemplate` sends plain text only and omits the HTML part.
 */
export function emailContent(delivery: DeliveredEmail, language: EmailLanguage): EmailContent;
export function emailContent(
  delivery: DeliveredEmail,
  language: EmailLanguage,
  templates: AdminEmailTemplates,
): CustomEmailContent;
export function emailContent(
  delivery: DeliveredEmail,
  language: EmailLanguage,
  templates?: AdminEmailTemplates,
): EmailContent | CustomEmailContent {
  const { submission } = delivery;
  const words = copy[language];
  const formName = oneLine(submission.formName);
  const email = delivery.fields["email"];
  const received = formatUtcTimestamp(submission.receivedAt, language);
  const defaultSubject = subjectFor(words.subject, words.colon, submission.formName);
  const entries = Object.entries(delivery.fields).map(([name, value]) => {
    const lines = multiline(value);
    const empty = lines === "";
    return { label: oneLine(name), value: empty ? words.empty : lines, empty };
  });
  const formattedFields = entries
    .map(({ label, value }) => `${label}${words.colon}\n${value}`)
    .join("\n\n");
  const templateValues = {
    formName: submission.formName,
    receivedAt: submission.receivedAt,
    submissionId: submission.id,
    deliveryId: delivery.deliveryId,
    language,
    fields: delivery.fields,
    formattedFields,
  };

  let subject = defaultSubject;
  if (templates?.subjectTemplate !== null && templates?.subjectTemplate !== undefined) {
    const parsedSubject = parseEmailTemplate(
      templates.subjectTemplate,
      "admin-notification",
      "subject",
    );
    if (Result.isSuccess(parsedSubject)) {
      const rendered = renderAdminTemplate(parsedSubject.success, templateValues);
      if (rendered !== "") subject = rendered;
    }
  }

  const replyTo = email !== undefined && isAddress(email) ? Option.some(email) : Option.none();

  if (templates?.bodyTemplate !== null && templates?.bodyTemplate !== undefined) {
    const parsedBody = parseEmailTemplate(templates.bodyTemplate, "admin-notification", "body");
    if (Result.isSuccess(parsedBody)) {
      const rendered = renderAdminTemplate(parsedBody.success, templateValues);
      if (rendered.trim() !== "") {
        return {
          subject,
          text: rendered,
          replyTo,
        };
      }
    }
  }

  const text = [
    words.intro(formName),
    ...entries.map(({ label, value }) => `${label}${words.colon}\n${value}`),
    [
      "-- ",
      `${words.form}${words.colon} ${formName}`,
      `${words.received}${words.colon} ${received}`,
      `${words.deliveryId}${words.colon} ${delivery.deliveryId}`,
    ].join("\n"),
    words.duplicates,
  ].join("\n\n");
  const html = renderEmailLayout({
    language,
    title: subject,
    maxWidth: 580,
    bodyHtml: [
      emailParagraph(words.intro(formName)),
      emailFields(entries),
      emailMeta([
        { label: `${words.form}${words.colon}`, value: formName },
        { label: `${words.received}${words.colon}`, value: received },
        { label: `${words.deliveryId}${words.colon}`, value: delivery.deliveryId },
      ]),
    ],
    reason: words.duplicates,
  });
  return {
    subject,
    html,
    text: `${text}\n`,
    replyTo,
  };
}

export interface TestEmail {
  readonly testId: DeliveryId;
  readonly formName: string;
  /** Milliseconds since the epoch. */
  readonly sentAt: number;
}

/** The email that tests a target from the dashboard. Its subject and body say it is a test. */
export function testEmailContent(test: TestEmail, language: EmailLanguage): EmailContent {
  const words = copy[language];
  const formName = oneLine(test.formName);
  const sent = formatUtcTimestamp(test.sentAt, language);
  const subject = subjectFor(words.testSubject, words.colon, test.formName);
  const text = [
    words.testIntro(formName),
    words.testNote,
    [
      "-- ",
      `${words.form}${words.colon} ${formName}`,
      `${words.sent}${words.colon} ${sent}`,
      `${words.testId}${words.colon} ${test.testId}`,
    ].join("\n"),
  ].join("\n\n");
  const html = renderEmailLayout({
    language,
    title: subject,
    maxWidth: 580,
    bodyHtml: [
      emailParagraph(words.testIntro(formName)),
      emailParagraph(words.testNote),
      emailMeta([
        { label: `${words.form}${words.colon}`, value: formName },
        { label: `${words.sent}${words.colon}`, value: sent },
        { label: `${words.testId}${words.colon}`, value: test.testId },
      ]),
    ],
    reason: words.testNote,
  });
  return {
    subject,
    html,
    text: `${text}\n`,
    replyTo: Option.none(),
  };
}
