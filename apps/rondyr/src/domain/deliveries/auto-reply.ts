import { Option, Result, Schema } from "effect";

import { isSubmittedFieldName, type SubmissionFields } from "../submissions/submission-fields.ts";
import { SubmissionId } from "../submissions/submission.id.ts";
import { EmailAddress, EmailLanguage } from "./email.ts";
import {
  finalizeSubject,
  oneLine,
  parseEmailTemplate,
  renderAutoReplyTemplate,
  TemplateField,
  TemplateRefusalReason,
} from "./email-template.ts";

export const defaultAutoReplyEmailField = "email";

/** Maximum auto-replies sent to a single recipient address per UTC day across the instance. */
export const maxRecipientAutoRepliesPerDay = 3;

/** Fixed headers allowlisted by both Resend and Cloudflare Email Sending (RFC 3834). */
export const autoReplyHeaders = {
  "Auto-Submitted": "auto-replied",
  Precedence: "bulk",
} as const;

const blockedLocalParts = new Set([
  "mailer-daemon",
  "postmaster",
  "noreply",
  "no-reply",
  "donotreply",
  "do-not-reply",
  "autoreply",
  "auto-reply",
  "bounce",
  "bounces",
]);

const asciiWhitespace = /^[ \t\r\n]+|[ \t\r\n]+$/gu;
const isAddress = Schema.is(EmailAddress);

/** Starter subject and body templates used when an admin enables auto-replies for the first time. */
export const autoReplyStarterTemplates = {
  en: {
    subject: "We received your message ({{form.name}})",
    body: [
      "Hello,",
      "",
      "We received your message sent through {{form.name}} on {{submission.received_at}}.",
      "",
      "Reference: {{submission.id}}",
    ].join("\n"),
  },
  fr: {
    subject: "Nous avons bien reçu votre message ({{form.name}})",
    body: [
      "Bonjour,",
      "",
      "Nous avons bien reçu votre message envoyé via {{form.name}} le {{submission.received_at}}.",
      "",
      "Référence : {{submission.id}}",
    ].join("\n"),
  },
} as const satisfies Record<EmailLanguage, { readonly subject: string; readonly body: string }>;

const fallbackCopy = {
  en: {
    subjectPrefix: "Confirmation:",
    testPrefix: "[Test]",
    testBanner: (formName: string) =>
      `Test auto-reply sent from the Rondyr dashboard for “${formName}”. No visitor received this email.`,
  },
  fr: {
    subjectPrefix: "Confirmation :",
    testPrefix: "[Essai]",
    testBanner: (formName: string) =>
      `Réponse automatique d’essai envoyée depuis le dashboard Rondyr pour « ${formName} ». Aucun visiteur n’a reçu cet e-mail.`,
  },
} as const;

export const AutoReplySettings = Schema.Struct({
  active: Schema.Boolean,
  emailField: Schema.String,
  replyTo: Schema.NullOr(EmailAddress),
  language: EmailLanguage,
  subjectTemplate: Schema.String,
  bodyTemplate: Schema.String,
});
export type AutoReplySettings = typeof AutoReplySettings.Type;

export const SaveAutoReply = Schema.Struct({
  active: Schema.Boolean,
  emailField: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(200))),
  replyTo: Schema.optionalKey(Schema.NullOr(Schema.String.check(Schema.isMaxLength(512)))),
  language: EmailLanguage,
  subjectTemplate: Schema.String.check(Schema.isMaxLength(1_000)),
  bodyTemplate: Schema.String.check(Schema.isMaxLength(16_000)),
});
export type SaveAutoReply = typeof SaveAutoReply.Type;

export const ReplyToRefusalReason = Schema.Literals(["invalid-address", "matches-sender"]);
export type ReplyToRefusalReason = typeof ReplyToRefusalReason.Type;

export const AutoReplyRequestError = Schema.Union([
  Schema.Struct({ error: Schema.Literal("email-field-refused") }),
  Schema.Struct({
    error: Schema.Literal("reply-to-refused"),
    reason: ReplyToRefusalReason,
  }),
  Schema.Struct({
    error: Schema.Literal("template-refused"),
    field: TemplateField,
    reason: TemplateRefusalReason,
  }),
  Schema.Struct({ error: Schema.Literal("email-provider-missing") }),
  Schema.Struct({ error: Schema.Literal("test-limit-unavailable") }),
]);
export type AutoReplyRequestError = typeof AutoReplyRequestError.Type;

export type AutoReplyLoopBlockReason = "matches-sender" | "matches-reply-to" | "automated-address";

/** Validate the submission field name that holds the respondent's email address. */
export function parseAutoReplyEmailField(
  input: string | undefined,
): Result.Result<string, "email-field-refused"> {
  if (input === undefined) return Result.succeed(defaultAutoReplyEmailField);
  const trimmed = input.trim();
  if (
    trimmed.length < 1 ||
    trimmed.length > 100 ||
    !isSubmittedFieldName(input) ||
    !isSubmittedFieldName(trimmed)
  ) {
    return Result.fail("email-field-refused");
  }
  return Result.succeed(trimmed);
}

/** Validate the optional bare `Reply-To` address for an auto-reply configuration. */
export function parseAutoReplyReplyTo(
  input: string | null | undefined,
  sender: Option.Option<EmailAddress>,
): Result.Result<EmailAddress | null, ReplyToRefusalReason> {
  if (input === undefined || input === null) return Result.succeed(null);
  if (!isAddress(input)) return Result.fail("invalid-address");
  if (Option.isSome(sender) && input.toLowerCase() === sender.value.toLowerCase()) {
    return Result.fail("matches-sender");
  }
  return Result.succeed(input);
}

/**
 * Validate a complete `PUT .../auto-reply` payload, returning normalized settings
 * or the typed `AutoReplyRequestError` refusal.
 */
export function parseAutoReplySettings(
  input: SaveAutoReply,
  sender: Option.Option<EmailAddress>,
): Result.Result<AutoReplySettings, AutoReplyRequestError> {
  const emailField = parseAutoReplyEmailField(input.emailField);
  if (Result.isFailure(emailField)) {
    return Result.fail({ error: "email-field-refused" });
  }
  const replyTo = parseAutoReplyReplyTo(input.replyTo, sender);
  if (Result.isFailure(replyTo)) {
    return Result.fail({ error: "reply-to-refused", reason: replyTo.failure });
  }
  const subject = parseEmailTemplate(input.subjectTemplate, "auto-reply", "subject");
  if (Result.isFailure(subject)) {
    return Result.fail({ error: "template-refused", field: "subject", reason: subject.failure });
  }
  const body = parseEmailTemplate(input.bodyTemplate, "auto-reply", "body");
  if (Result.isFailure(body)) {
    return Result.fail({ error: "template-refused", field: "body", reason: body.failure });
  }
  return Result.succeed({
    active: input.active,
    emailField: emailField.success,
    replyTo: replyTo.success,
    language: input.language,
    subjectTemplate: subject.success.source,
    bodyTemplate: body.success.source,
  });
}

/**
 * Extract the respondent's email address from `fields[emailField]`.
 * Trims ASCII whitespace and requires a valid bare `EmailAddress`.
 */
export function extractRespondentEmail(
  fields: typeof SubmissionFields.Type,
  emailField: string,
): Option.Option<EmailAddress> {
  if (!Object.hasOwn(fields, emailField)) return Option.none();
  const raw = fields[emailField];
  if (raw === undefined) return Option.none();
  const trimmed = raw.replace(asciiWhitespace, "");
  return isAddress(trimmed) ? Option.some(trimmed) : Option.none();
}

/**
 * Check whether sending an auto-reply to `recipient` would risk a mail loop or
 * target a system/automated address.
 */
export function autoReplyLoopBlockReason(
  recipient: EmailAddress,
  sender: EmailAddress,
  replyTo: Option.Option<EmailAddress>,
): Option.Option<AutoReplyLoopBlockReason> {
  const lower = recipient.toLowerCase();
  if (lower === sender.toLowerCase()) return Option.some("matches-sender");
  if (Option.isSome(replyTo) && lower === replyTo.value.toLowerCase()) {
    return Option.some("matches-reply-to");
  }
  const localPart = lower.slice(0, lower.lastIndexOf("@"));
  const baseLocalPart = localPart.split("+", 1)[0] ?? localPart;
  if (blockedLocalParts.has(localPart) || blockedLocalParts.has(baseLocalPart)) {
    return Option.some("automated-address");
  }
  return Option.none();
}

export interface RenderedAutoReply {
  readonly subject: string;
  readonly text: string;
  readonly replyTo: Option.Option<EmailAddress>;
  readonly headers: typeof autoReplyHeaders;
}

export interface AutoReplyRenderInput {
  readonly formName: string;
  readonly receivedAt: number;
  readonly submissionId: SubmissionId;
  readonly language: EmailLanguage;
  readonly subjectTemplate: string;
  readonly bodyTemplate: string;
  readonly replyTo: EmailAddress | null;
}

function defaultAutoReplySubject(formName: string, language: EmailLanguage): string {
  const name = oneLine(formName);
  const { subjectPrefix } = fallbackCopy[language];
  return finalizeSubject(
    name === "" ? subjectPrefix.replace(/:$/u, "") : `${subjectPrefix} ${name}`,
  );
}

/**
 * Render a stored auto-reply template into a plain-text email with RFC 3834 headers.
 * Returns a failure if a stored template fails validation.
 */
export function renderAutoReplyEmail(
  input: AutoReplyRenderInput,
): Result.Result<RenderedAutoReply, TemplateRefusalReason> {
  const parsedSubject = parseEmailTemplate(input.subjectTemplate, "auto-reply", "subject");
  if (Result.isFailure(parsedSubject)) return Result.fail(parsedSubject.failure);
  const parsedBody = parseEmailTemplate(input.bodyTemplate, "auto-reply", "body");
  if (Result.isFailure(parsedBody)) return Result.fail(parsedBody.failure);

  const values = {
    formName: input.formName,
    receivedAt: input.receivedAt,
    submissionId: input.submissionId,
    language: input.language,
  };
  const renderedSubject = renderAutoReplyTemplate(parsedSubject.success, values);
  const subject =
    renderedSubject === ""
      ? defaultAutoReplySubject(input.formName, input.language)
      : renderedSubject;
  const text = renderAutoReplyTemplate(parsedBody.success, values);

  return Result.succeed({
    subject,
    text,
    replyTo: Option.fromNullOr(input.replyTo),
    headers: autoReplyHeaders,
  });
}

/**
 * Render a test auto-reply with sample data, clearly marked as a test in subject and body.
 */
export function renderTestAutoReplyEmail(
  input: AutoReplyRenderInput,
): Result.Result<RenderedAutoReply, TemplateRefusalReason> {
  const rendered = renderAutoReplyEmail(input);
  if (Result.isFailure(rendered)) return rendered;
  const words = fallbackCopy[input.language];
  const formName = oneLine(input.formName);
  return Result.succeed({
    subject: finalizeSubject(`${words.testPrefix} ${rendered.success.subject}`),
    text: `${words.testBanner(formName)}\n\n---\n\n${rendered.success.text}`,
    replyTo: rendered.success.replyTo,
    headers: autoReplyHeaders,
  });
}

const sampleSubmissionId = SubmissionId.make("0196a8c0-7b2e-4f1a-9c3d-8e5f1a2b3c4d");
const sampleReceivedAt = Date.UTC(2026, 10, 20, 14, 3, 0);

export interface AutoReplyPreview {
  readonly subject: Result.Result<string, TemplateRefusalReason>;
  readonly body: Result.Result<string, TemplateRefusalReason>;
}

/**
 * Render a live plain-text preview of an auto-reply draft with fixed sample data.
 * Used by the dashboard editor without calling the server.
 */
export function previewAutoReply(input: {
  readonly formName: string;
  readonly language: EmailLanguage;
  readonly subjectTemplate: string;
  readonly bodyTemplate: string;
}): AutoReplyPreview {
  const values = {
    formName: input.formName,
    receivedAt: sampleReceivedAt,
    submissionId: sampleSubmissionId,
    language: input.language,
  };
  const parsedSubject = parseEmailTemplate(input.subjectTemplate, "auto-reply", "subject");
  const parsedBody = parseEmailTemplate(input.bodyTemplate, "auto-reply", "body");
  return {
    subject: Result.map(parsedSubject, (parsed) => {
      const rendered = renderAutoReplyTemplate(parsed, values);
      return rendered === "" ? defaultAutoReplySubject(input.formName, input.language) : rendered;
    }),
    body: Result.map(parsedBody, (parsed) => renderAutoReplyTemplate(parsed, values)),
  };
}
