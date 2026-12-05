import { Result, Schema } from "effect";

import { isSubmittedFieldName, type SubmissionFields } from "../submissions/submission-fields.ts";
import type { SubmissionId } from "../submissions/submission.id.ts";
import type { DeliveryId } from "./delivery.ts";
import type { EmailLanguage } from "./email.ts";

export const maxSubjectTemplateLength = 200;

export const maxBodyTemplateLength = 4_000;

export const maxTemplatePlaceholders = 20;

export const maxRenderedSubjectLength = 150;

export const TemplateField = Schema.Literals(["subject", "body"]);
export type TemplateField = typeof TemplateField.Type;

export const TemplateKind = Schema.Literals(["admin-notification", "auto-reply"]);
export type TemplateKind = typeof TemplateKind.Type;

export const TemplateRefusalReason = Schema.Literals([
  "empty",
  "too-long",
  "control-characters",
  "unclosed-placeholder",
  "unknown-placeholder",
  "invalid-field-name",
  "too-many-placeholders",
]);
export type TemplateRefusalReason = typeof TemplateRefusalReason.Type;

/** Allowed placeholders in admin notification templates, by field. */
export const adminNotificationPlaceholders = {
  subject: [
    "{{form.name}}",
    "{{submission.received_at}}",
    "{{submission.id}}",
    "{{delivery.id}}",
    "{{field.<name>}}",
  ],
  body: [
    "{{form.name}}",
    "{{submission.fields}}",
    "{{field.<name>}}",
    "{{submission.received_at}}",
    "{{submission.id}}",
    "{{delivery.id}}",
  ],
} as const;

/** Allowed placeholders in respondent auto-reply templates. */
export const autoReplyPlaceholders = [
  "{{form.name}}",
  "{{submission.received_at}}",
  "{{submission.id}}",
] as const;

const utc = { dateStyle: "long", timeStyle: "long", timeZone: "UTC" } as const;

const dateFormatters = {
  en: new Intl.DateTimeFormat("en-GB", utc),
  fr: new Intl.DateTimeFormat("fr-FR", utc),
} as const;

/** Format a Unix millisecond timestamp in UTC using the language's long date and time format. */
export function formatUtcTimestamp(timestamp: number, language: EmailLanguage): string {
  return dateFormatters[language].format(timestamp);
}

// Control characters (C0 and C1) and Unicode line and paragraph separators.
const subjectControls = /[\p{Cc}\u2028\u2029]/u;
const lineBreaks = /[\p{Cc}\u2028\u2029]+/gu;
const spaces = /\s+/gu;
// Line breaks in a body or field value are kept as \n. Other non-tab control characters are removed.
const valueLineBreaks = /\r\n?|[\u2028\u2029]/gu;
const valueControls = /[^\P{Cc}\n\t]/gu;
const forbiddenBodyControls = /[^\P{Cc}\n\t]/u;

/** One line of text: line breaks and control characters become single spaces. */
export function oneLine(text: string): string {
  return text.replace(lineBreaks, " ").replace(spaces, " ").trim();
}

/** Multi-line plain text: line breaks become \n and other non-tab control characters are removed. */
export function multiline(text: string): string {
  return text.replace(valueLineBreaks, "\n").replace(valueControls, "");
}

/** Collapse whitespace to one line and cap at 150 characters with an ellipsis. */
export function finalizeSubject(text: string): string {
  const single = oneLine(text);
  return single.length > maxRenderedSubjectLength
    ? `${single.slice(0, maxRenderedSubjectLength - 1)}…`
    : single;
}

export type TemplateSegment =
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "form.name" }
  | { readonly kind: "submission.received_at" }
  | { readonly kind: "submission.id" }
  | { readonly kind: "delivery.id" }
  | { readonly kind: "submission.fields" }
  | { readonly kind: "field"; readonly name: string };

export interface ParsedEmailTemplate {
  readonly kind: TemplateKind;
  readonly field: TemplateField;
  /** Normalized source text (body line breaks normalized to `\n`). */
  readonly source: string;
  readonly segments: ReadonlyArray<TemplateSegment>;
}

const maxFieldNameLength = 100;

function parsePlaceholder(
  token: string,
  kind: TemplateKind,
  field: TemplateField,
): Result.Result<TemplateSegment, TemplateRefusalReason> {
  if (token === "form.name") return Result.succeed({ kind: "form.name" });
  if (token === "submission.received_at") {
    return Result.succeed({ kind: "submission.received_at" });
  }
  if (token === "submission.id") return Result.succeed({ kind: "submission.id" });
  if (token === "delivery.id") {
    return kind === "admin-notification"
      ? Result.succeed({ kind: "delivery.id" })
      : Result.fail("unknown-placeholder");
  }
  if (token === "submission.fields") {
    return kind === "admin-notification" && field === "body"
      ? Result.succeed({ kind: "submission.fields" })
      : Result.fail("unknown-placeholder");
  }
  if (token.startsWith("field.")) {
    if (kind !== "admin-notification") return Result.fail("unknown-placeholder");
    const name = token.slice("field.".length);
    if (
      name.length < 1 ||
      name.length > maxFieldNameLength ||
      name.includes("{") ||
      name.includes("}") ||
      !isSubmittedFieldName(name)
    ) {
      return Result.fail("invalid-field-name");
    }
    return Result.succeed({ kind: "field", name });
  }
  return Result.fail("unknown-placeholder");
}

/**
 * Parse and validate a plain-text subject or body template.
 * Returns normalized source text and single-pass segments, or a typed refusal reason.
 */
export function parseEmailTemplate(
  input: string,
  kind: TemplateKind,
  field: TemplateField,
): Result.Result<ParsedEmailTemplate, TemplateRefusalReason> {
  if (input.length === 0) return Result.fail("empty");
  const normalized = field === "body" ? input.replace(valueLineBreaks, "\n") : input;
  const maxLength = field === "subject" ? maxSubjectTemplateLength : maxBodyTemplateLength;
  if (normalized.length > maxLength) return Result.fail("too-long");
  if (
    field === "subject" ? subjectControls.test(normalized) : forbiddenBodyControls.test(normalized)
  ) {
    return Result.fail("control-characters");
  }
  if (normalized.trim() === "") return Result.fail("empty");

  const segments: Array<TemplateSegment> = [];
  let cursor = 0;
  let placeholders = 0;

  while (cursor < normalized.length) {
    const open = normalized.indexOf("{{", cursor);
    if (open === -1) {
      segments.push({ kind: "text", value: normalized.slice(cursor) });
      break;
    }
    if (open > cursor) {
      segments.push({ kind: "text", value: normalized.slice(cursor, open) });
    }
    const close = normalized.indexOf("}}", open + 2);
    if (close === -1) return Result.fail("unclosed-placeholder");
    const token = normalized.slice(open + 2, close);
    if (token.includes("{{")) return Result.fail("unclosed-placeholder");

    const parsed = parsePlaceholder(token, kind, field);
    if (Result.isFailure(parsed)) return Result.fail(parsed.failure);
    placeholders += 1;
    if (placeholders > maxTemplatePlaceholders) return Result.fail("too-many-placeholders");
    segments.push(parsed.success);
    cursor = close + 2;
  }

  return Result.succeed({ kind, field, source: normalized, segments });
}

export interface AdminTemplateValues {
  readonly formName: string;
  readonly receivedAt: number;
  readonly submissionId: SubmissionId;
  readonly deliveryId: DeliveryId;
  readonly language: EmailLanguage;
  readonly fields: typeof SubmissionFields.Type;
  readonly formattedFields: string;
}

export interface AutoReplyTemplateValues {
  readonly formName: string;
  readonly receivedAt: number;
  readonly submissionId: SubmissionId;
  readonly language: EmailLanguage;
}

/**
 * Render a parsed admin notification template in a single pass.
 * Submitted field values are never re-parsed for placeholders.
 */
export function renderAdminTemplate(
  template: ParsedEmailTemplate,
  values: AdminTemplateValues,
): string {
  const formName = oneLine(values.formName);
  const receivedAt = formatUtcTimestamp(values.receivedAt, values.language);
  const rendered = template.segments
    .map((segment) => {
      switch (segment.kind) {
        case "text":
          return segment.value;
        case "form.name":
          return formName;
        case "submission.received_at":
          return receivedAt;
        case "submission.id":
          return values.submissionId;
        case "delivery.id":
          return values.deliveryId;
        case "submission.fields":
          return values.formattedFields;
        case "field": {
          if (!Object.hasOwn(values.fields, segment.name)) return "";
          const raw = values.fields[segment.name];
          if (raw === undefined || raw === "") return "";
          return template.field === "subject" ? oneLine(raw) : multiline(raw);
        }
      }
    })
    .join("");
  return template.field === "subject" ? finalizeSubject(rendered) : rendered;
}

/**
 * Render a parsed respondent auto-reply template in a single pass.
 * Only form name, UTC timestamp, and submission ID are substituted.
 */
export function renderAutoReplyTemplate(
  template: ParsedEmailTemplate,
  values: AutoReplyTemplateValues,
): string {
  const formName = oneLine(values.formName);
  const receivedAt = formatUtcTimestamp(values.receivedAt, values.language);
  const rendered = template.segments
    .map((segment) => {
      switch (segment.kind) {
        case "text":
          return segment.value;
        case "form.name":
          return formName;
        case "submission.received_at":
          return receivedAt;
        case "submission.id":
          return values.submissionId;
        case "delivery.id":
        case "submission.fields":
        case "field":
          return "";
      }
    })
    .join("");
  return template.field === "subject" ? finalizeSubject(rendered) : rendered;
}
