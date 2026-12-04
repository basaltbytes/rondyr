import { Schema } from "effect";

import { EmailAddress, EmailLanguage } from "../../../domain/deliveries/email.ts";

/**
 * `notification_targets.configuration` of a singleton target of type `auto-reply`.
 */
export const AutoReplyConfiguration = Schema.Struct({
  emailField: Schema.String,
  replyTo: Schema.optionalKey(EmailAddress),
  language: EmailLanguage,
  subjectTemplate: Schema.String,
  bodyTemplate: Schema.String,
});
export type AutoReplyConfiguration = typeof AutoReplyConfiguration.Type;
