import {
  autoReplyStarterTemplateFor,
  defaultAutoReplyEmailField,
  previewAutoReply,
  type AutoReplyPreview,
  type AutoReplySettings,
  type SaveAutoReply,
} from "@rondyr/deliveries/auto-reply";
import type { EmailLanguage } from "@rondyr/deliveries/email";

export interface AutoReplyDraft {
  readonly active: boolean;
  readonly emailField: string;
  readonly replyTo: string;
  readonly language: EmailLanguage;
  readonly subjectTemplate: string;
  readonly bodyTemplate: string;
}

/** Build the editable draft from stored settings, or starter defaults in `fallbackLanguage`. */
export function initialAutoReplyDraft(
  saved: AutoReplySettings | null,
  fallbackLanguage: EmailLanguage,
): AutoReplyDraft {
  if (saved !== null) {
    return {
      active: saved.active,
      emailField: saved.emailField,
      replyTo: saved.replyTo ?? "",
      language: saved.language,
      subjectTemplate: saved.subjectTemplate,
      bodyTemplate: saved.bodyTemplate,
    };
  }
  const starter = autoReplyStarterTemplateFor(fallbackLanguage);
  return {
    active: false,
    emailField: defaultAutoReplyEmailField,
    replyTo: "",
    language: fallbackLanguage,
    subjectTemplate: starter.subject,
    bodyTemplate: starter.body,
  };
}

/**
 * Change the draft language, replacing starter subject/body text with the new
 * language's starter copy if the admin has not edited them yet.
 */
export function withAutoReplyLanguage(
  draft: AutoReplyDraft,
  nextLanguage: EmailLanguage,
): AutoReplyDraft {
  const previousStarter = autoReplyStarterTemplateFor(draft.language);
  const nextStarter = autoReplyStarterTemplateFor(nextLanguage);
  return {
    ...draft,
    language: nextLanguage,
    subjectTemplate:
      draft.subjectTemplate === previousStarter.subject
        ? nextStarter.subject
        : draft.subjectTemplate,
    bodyTemplate:
      draft.bodyTemplate === previousStarter.body ? nextStarter.body : draft.bodyTemplate,
  };
}

/** Convert the form draft into the `PUT .../auto-reply` request body. */
export function toSaveAutoReply(draft: AutoReplyDraft): SaveAutoReply {
  const trimmedReplyTo = draft.replyTo.trim();
  const trimmedField = draft.emailField.trim();
  return {
    active: draft.active,
    emailField: trimmedField === "" ? defaultAutoReplyEmailField : trimmedField,
    replyTo: trimmedReplyTo === "" ? null : trimmedReplyTo,
    language: draft.language,
    subjectTemplate: draft.subjectTemplate,
    bodyTemplate: draft.bodyTemplate,
  };
}

/** Compute the live plain-text preview for the current draft using sample data. */
export function previewAutoReplyDraft(draft: AutoReplyDraft, formName: string): AutoReplyPreview {
  return previewAutoReply({
    formName,
    language: draft.language,
    subjectTemplate: draft.subjectTemplate,
    bodyTemplate: draft.bodyTemplate,
  });
}
