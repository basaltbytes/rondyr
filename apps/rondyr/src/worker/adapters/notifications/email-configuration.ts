import { Schema } from "effect";

import { EmailLanguage, EmailRecipients } from "../../../domain/deliveries/email.ts";

/**
 * `notification_targets.configuration` of a target of type `email`. A target
 * stored before the language or template settings omits those keys.
 */
export const EmailConfiguration = Schema.Struct({
  recipients: EmailRecipients,
  language: Schema.optionalKey(EmailLanguage),
  subjectTemplate: Schema.optionalKey(Schema.String),
  bodyTemplate: Schema.optionalKey(Schema.String),
});
