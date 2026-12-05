import { Result } from "effect";
import { describe, expect, it } from "vitest";

import { autoReplyStarterTemplateFor } from "@rondyr/deliveries/auto-reply";
import { EmailAddress } from "@rondyr/deliveries/email";

import {
  initialAutoReplyDraft,
  previewAutoReplyDraft,
  toSaveAutoReply,
  withAutoReplyLanguage,
} from "./auto-reply-draft.ts";

describe("auto-reply draft helpers", () => {
  it("prefills starter copy in the chosen language when no settings are stored yet", () => {
    const en = initialAutoReplyDraft(null, "en");
    expect(en).toEqual({
      active: false,
      emailField: "email",
      replyTo: "",
      language: "en",
      subjectTemplate: autoReplyStarterTemplateFor("en").subject,
      bodyTemplate: autoReplyStarterTemplateFor("en").body,
    });

    const fr = initialAutoReplyDraft(null, "fr");
    expect(fr.language).toBe("fr");
    expect(fr.subjectTemplate).toBe(autoReplyStarterTemplateFor("fr").subject);
    expect(fr.bodyTemplate).toBe(autoReplyStarterTemplateFor("fr").body);
  });

  it("replaces starter copy when switching language, but keeps admin edits", () => {
    const starter = initialAutoReplyDraft(null, "en");
    const switched = withAutoReplyLanguage(starter, "fr");
    expect(switched.subjectTemplate).toBe(autoReplyStarterTemplateFor("fr").subject);
    expect(switched.bodyTemplate).toBe(autoReplyStarterTemplateFor("fr").body);

    const customized = {
      ...starter,
      subjectTemplate: "Custom subject ({{form.name}})",
    };
    const switchedCustomized = withAutoReplyLanguage(customized, "fr");
    expect(switchedCustomized.subjectTemplate).toBe("Custom subject ({{form.name}})");
    expect(switchedCustomized.bodyTemplate).toBe(autoReplyStarterTemplateFor("fr").body);
  });

  it("normalizes blank replyTo to null and blank emailField to default when saving", () => {
    const saved = toSaveAutoReply({
      active: true,
      emailField: "  ",
      replyTo: "   ",
      language: "en",
      subjectTemplate: "Thanks",
      bodyTemplate: "We got your message.",
    });
    expect(saved).toEqual({
      active: true,
      emailField: "email",
      replyTo: null,
      language: "en",
      subjectTemplate: "Thanks",
      bodyTemplate: "We got your message.",
    });

    const fromStored = initialAutoReplyDraft(
      {
        active: true,
        emailField: "courriel",
        replyTo: EmailAddress.make("aide@example.test"),
        language: "fr",
        subjectTemplate: "Merci",
        bodyTemplate: "Bien reçu.",
      },
      "en",
    );
    expect(toSaveAutoReply(fromStored)).toEqual({
      active: true,
      emailField: "courriel",
      replyTo: "aide@example.test",
      language: "fr",
      subjectTemplate: "Merci",
      bodyTemplate: "Bien reçu.",
    });
  });

  it("renders a live plain-text preview with sample values and flags invalid placeholders", () => {
    const draft = initialAutoReplyDraft(null, "en");
    const preview = previewAutoReplyDraft(draft, "Pottery studio");
    expect(Result.isSuccess(preview.subject)).toBe(true);
    expect(Result.isSuccess(preview.body)).toBe(true);
    if (Result.isSuccess(preview.subject) && Result.isSuccess(preview.body)) {
      expect(preview.subject.success).toBe("We received your message (Pottery studio)");
      expect(preview.body.success).toContain("Pottery studio");
      expect(preview.body.success).toContain("20 November 2026 at 14:03:00 UTC");
    }

    const refused = previewAutoReplyDraft(
      { ...draft, bodyTemplate: "Hi {{field.name}}" },
      "Pottery studio",
    );
    expect(refused.body).toEqual(Result.fail("unknown-placeholder"));
  });
});
