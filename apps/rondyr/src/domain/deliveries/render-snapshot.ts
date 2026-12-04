import { Schema } from "effect";

import { EmailAddress, EmailLanguage } from "./email.ts";

/**
 * Non-secret, non-PII rendering inputs captured at acceptance time so every
 * automatic and manual retry renders byte-for-byte identical output under
 * the same Resend Idempotency-Key.
 */
export const EmailRenderSnapshot = Schema.Struct({
  version: Schema.Literal(1),
  type: Schema.Literal("email"),
  formName: Schema.String,
  language: EmailLanguage,
  subjectTemplate: Schema.NullOr(Schema.String),
  bodyTemplate: Schema.NullOr(Schema.String),
});
export type EmailRenderSnapshot = typeof EmailRenderSnapshot.Type;

export const AutoReplyRenderSnapshot = Schema.Struct({
  version: Schema.Literal(1),
  type: Schema.Literal("auto-reply"),
  formName: Schema.String,
  emailField: Schema.String,
  replyTo: Schema.NullOr(EmailAddress),
  language: EmailLanguage,
  subjectTemplate: Schema.String,
  bodyTemplate: Schema.String,
});
export type AutoReplyRenderSnapshot = typeof AutoReplyRenderSnapshot.Type;

export const DeliveryRenderSnapshot = Schema.Union([EmailRenderSnapshot, AutoReplyRenderSnapshot]);
export type DeliveryRenderSnapshot = typeof DeliveryRenderSnapshot.Type;
