import { assert, describe, it } from "@effect/vitest";
import { Option, Result } from "effect";

import {
  autoReplyHeaders,
  autoReplyLoopBlockReason,
  extractRespondentEmail,
  parseAutoReplySettings,
  previewAutoReply,
  renderAutoReplyEmail,
  renderTestAutoReplyEmail,
} from "./auto-reply.ts";
import { DeliveryId } from "./delivery.ts";
import { EmailAddress } from "./email.ts";
import { emailContent } from "./email-message.ts";
import {
  maxBodyTemplateLength,
  maxSubjectTemplateLength,
  parseEmailTemplate,
  renderAdminTemplate,
  type TemplateRefusalReason,
} from "./email-template.ts";
import { SubmissionId } from "../submissions/submission.id.ts";

const deliveryId = DeliveryId.make("0f6c1a62-6b8e-4c43-9f5e-2d3a9b7c4e11");
const submissionId = SubmissionId.make("6b1d2e3f-4051-4263-9b7c-8d9e0f1a2b01");
const receivedAt = Date.UTC(2026, 10, 20, 14, 3, 0);

const sampleDelivery = {
  deliveryId,
  submission: {
    id: submissionId,
    receivedAt,
    formPublicId: "contact",
    formName: "Pottery classes",
  },
  fields: {
    email: "ada@example.test",
    name: "Ada Lovelace",
    message: "Is there room on Saturday?",
    empty: "",
  },
};

describe("parseEmailTemplate and renderAdminTemplate", () => {
  it("parses and renders all allowed admin notification placeholders in a single pass", () => {
    const subject = parseEmailTemplate(
      "[{{form.name}}] {{field.name}} ({{submission.id}} / {{delivery.id}}) at {{submission.received_at}}",
      "admin-notification",
      "subject",
    );
    const body = parseEmailTemplate(
      "Form: {{form.name}}\nAt: {{submission.received_at}}\nFrom: {{field.name}}\nMissing: [{{field.company}}]\nEmpty: [{{field.empty}}]\nProto: [{{field.toString}}]\n\n{{submission.fields}}\n\nIDs: {{submission.id}} / {{delivery.id}}",
      "admin-notification",
      "body",
    );
    if (Result.isFailure(subject) || Result.isFailure(body)) {
      return assert.fail("Expected valid templates");
    }

    const email = emailContent(sampleDelivery, "en", {
      subjectTemplate: subject.success.source,
      bodyTemplate: body.success.source,
    });

    assert.strictEqual(email.html, undefined);
    assert.strictEqual(
      email.subject,
      `[Pottery classes] Ada Lovelace (${submissionId} / ${deliveryId}) at 20 November 2026 at 14:03:00 UTC`,
    );
    assert.include(email.text, "Form: Pottery classes\n");
    assert.include(email.text, "At: 20 November 2026 at 14:03:00 UTC\n");
    assert.include(email.text, "From: Ada Lovelace\n");
    assert.include(email.text, "Missing: []\n");
    assert.include(email.text, "Empty: []\n");
    assert.include(email.text, "Proto: []\n");
    assert.include(email.text, "email:\nada@example.test\n\nname:\nAda Lovelace");
    assert.include(email.text, "empty:\n(empty)");
    assert.include(email.text, `IDs: ${submissionId} / ${deliveryId}`);
  });

  it("never expands placeholders recursively inside visitor field values", () => {
    const rendered = emailContent(
      {
        ...sampleDelivery,
        fields: {
          name: "{{form.name}} {{delivery.id}}",
          message: "Literal {{submission.id}} and {{field.name}}",
        },
      },
      "en",
      {
        subjectTemplate: "From {{field.name}}",
        bodyTemplate: "Name: {{field.name}}\nMessage: {{field.message}}",
      },
    );

    assert.strictEqual(rendered.subject, "From {{form.name}} {{delivery.id}}");
    assert.strictEqual(
      rendered.text,
      "Name: {{form.name}} {{delivery.id}}\nMessage: Literal {{submission.id}} and {{field.name}}",
    );
  });

  it("normalizes CRLF and Unicode line separators in bodies and strips control characters from rendered values", () => {
    const parsedBody = parseEmailTemplate(
      "Line 1\r\nLine 2\rLine 3\u2028Line 4\u2029\tIndented {{field.message}}",
      "admin-notification",
      "body",
    );
    if (Result.isFailure(parsedBody)) return assert.fail("Expected valid body template");
    assert.strictEqual(
      parsedBody.success.source,
      "Line 1\nLine 2\nLine 3\nLine 4\n\tIndented {{field.message}}",
    );

    const rendered = renderAdminTemplate(parsedBody.success, {
      formName: "Contact",
      receivedAt,
      submissionId,
      deliveryId,
      language: "en",
      fields: { message: "A\r\nB\u0007C\u2028D" },
      formattedFields: "",
    });
    assert.strictEqual(rendered, "Line 1\nLine 2\nLine 3\nLine 4\n\tIndented A\nBC\nD");
  });

  it("collapses line breaks in rendered subjects, truncates at 150 chars, and falls back when empty", () => {
    const longValue = "x".repeat(200);
    const truncated = emailContent(
      {
        ...sampleDelivery,
        fields: { message: `Hello\r\nBcc: victim@example.test\n${longValue}` },
      },
      "en",
      { subjectTemplate: "Subject: {{field.message}}", bodyTemplate: null },
    );

    assert.strictEqual(truncated.subject.length, 150);
    assert.isTrue(truncated.subject.endsWith("…"));
    assert.notInclude(truncated.subject, "\r");
    assert.notInclude(truncated.subject, "\n");
    assert.isTrue(truncated.subject.startsWith("Subject: Hello Bcc: victim@example.test xxx"));
    // Without a custom bodyTemplate, default HTML and plain text are preserved.
    assert.isDefined(truncated.html);

    const emptyRendered = emailContent({ ...sampleDelivery, fields: { message: "   " } }, "en", {
      subjectTemplate: "{{field.missing}}",
      bodyTemplate: "{{field.missing}}",
    });
    assert.strictEqual(emptyRendered.subject, "New message: Pottery classes");
    assert.include(emptyRendered.text, "New message received through the form");
  });

  it("keeps default emailContent output unchanged when custom templates are unset", () => {
    const defaultEn = emailContent(sampleDelivery, "en");
    const nullTemplatesEn = emailContent(sampleDelivery, "en", {
      subjectTemplate: null,
      bodyTemplate: null,
    });
    assert.deepEqual(nullTemplatesEn, defaultEn);

    const defaultFr = emailContent(sampleDelivery, "fr");
    const nullTemplatesFr = emailContent(sampleDelivery, "fr", {
      subjectTemplate: null,
      bodyTemplate: null,
    });
    assert.deepEqual(nullTemplatesFr, defaultFr);
  });

  it("refuses every invalid admin template case with the expected TemplateRefusalReason", () => {
    const cases: ReadonlyArray<readonly [string, "subject" | "body", TemplateRefusalReason]> = [
      ["", "subject", "empty"],
      ["   ", "subject", "empty"],
      ["\n\t  \r\n", "body", "empty"],
      ["a".repeat(maxSubjectTemplateLength + 1), "subject", "too-long"],
      ["a".repeat(maxBodyTemplateLength + 1), "body", "too-long"],
      ["Line 1\nLine 2", "subject", "control-characters"],
      ["Line 1\u2028Line 2", "subject", "control-characters"],
      ["Line 1\x00Line 2", "body", "control-characters"],
      ["Line 1\x7fLine 2", "body", "control-characters"],
      ["Hello {{form.name", "subject", "unclosed-placeholder"],
      ["Hello {{form.name {{submission.id}}", "body", "unclosed-placeholder"],
      ["Hello {{unknown}}", "subject", "unknown-placeholder"],
      ["Hello {{submission.fields}}", "subject", "unknown-placeholder"],
      ["Hello {{ form.name }}", "body", "unknown-placeholder"],
      ["Hello {{field.}}", "subject", "invalid-field-name"],
      ["Hello {{field.__proto__}}", "body", "invalid-field-name"],
      ["Hello {{field.constructor}}", "body", "invalid-field-name"],
      ["Hello {{field.prototype}}", "body", "invalid-field-name"],
      [`Hello {{field.${"a".repeat(101)}}}`, "body", "invalid-field-name"],
      ["Hello {{field.a{b}}", "body", "invalid-field-name"],
      ["Hello {{field.a\nb}}", "body", "invalid-field-name"],
      [
        Array.from({ length: 21 }, () => "{{form.name}}").join(" "),
        "body",
        "too-many-placeholders",
      ],
    ];

    for (const [input, field, expected] of cases) {
      const result = parseEmailTemplate(input, "admin-notification", field);
      assert.isTrue(Result.isFailure(result), `Expected refusal ${expected} for ${field} template`);
      if (Result.isFailure(result)) {
        assert.strictEqual(result.failure, expected, `Wrong refusal for ${field} template`);
      }
    }
  });

  it("refuses visitor fields, submission.fields, and delivery.id in auto-reply templates", () => {
    const cases: ReadonlyArray<readonly [string, "subject" | "body", TemplateRefusalReason]> = [
      ["", "subject", "empty"],
      ["   ", "body", "empty"],
      ["a".repeat(maxSubjectTemplateLength + 1), "subject", "too-long"],
      ["a".repeat(maxBodyTemplateLength + 1), "body", "too-long"],
      ["Hello\r\nWorld", "subject", "control-characters"],
      ["Hello\x07World", "body", "control-characters"],
      ["Hello {{form.name", "body", "unclosed-placeholder"],
      ["Hello {{field.name}}", "subject", "unknown-placeholder"],
      ["Hello {{field.email}}", "body", "unknown-placeholder"],
      ["Hello {{submission.fields}}", "body", "unknown-placeholder"],
      ["Hello {{delivery.id}}", "body", "unknown-placeholder"],
      ["Hello {{delivery.id}}", "subject", "unknown-placeholder"],
      [
        Array.from({ length: 21 }, () => "{{form.name}}").join(" "),
        "body",
        "too-many-placeholders",
      ],
    ];

    for (const [input, field, expected] of cases) {
      const result = parseEmailTemplate(input, "auto-reply", field);
      assert.isTrue(
        Result.isFailure(result),
        `Expected refusal ${expected} for auto-reply ${field}`,
      );
      if (Result.isFailure(result)) {
        assert.strictEqual(result.failure, expected);
      }
    }
  });
});

describe("auto-reply rendering, extraction, validation, and loop guards", () => {
  it("renders plain-text auto-replies and test auto-replies with RFC 3834 headers", () => {
    const rendered = renderAutoReplyEmail({
      formName: "Contact",
      receivedAt,
      submissionId,
      language: "fr",
      subjectTemplate: "Merci ({{form.name}})",
      bodyTemplate: "Reçu le {{submission.received_at}}\nRéf : {{submission.id}}",
      replyTo: EmailAddress.make("support@example.test"),
    });
    if (Result.isFailure(rendered)) return assert.fail("Expected valid auto-reply");
    assert.strictEqual(rendered.success.subject, "Merci (Contact)");
    assert.strictEqual(
      rendered.success.text,
      `Reçu le 20 novembre 2026 à 14:03:00 UTC\nRéf : ${submissionId}`,
    );
    assert.deepEqual(rendered.success.headers, autoReplyHeaders);
    assert.isTrue(
      Option.contains(rendered.success.replyTo, EmailAddress.make("support@example.test")),
    );

    const testEmail = renderTestAutoReplyEmail({
      formName: "Contact",
      receivedAt,
      submissionId,
      language: "en",
      subjectTemplate: "Thanks ({{form.name}})",
      bodyTemplate: "Received {{submission.id}}",
      replyTo: null,
    });
    if (Result.isFailure(testEmail)) return assert.fail("Expected valid test auto-reply");
    assert.strictEqual(testEmail.success.subject, "[Test] Thanks (Contact)");
    assert.include(testEmail.success.text, "No visitor received this email.");
    assert.include(testEmail.success.text, `Received ${submissionId}`);
    assert.deepEqual(testEmail.success.headers, autoReplyHeaders);
    assert.isTrue(Option.isNone(testEmail.success.replyTo));
  });

  it("extracts and trims valid respondent emails and rejects missing or malformed ones", () => {
    assert.deepEqual(
      extractRespondentEmail({ email: "  ada@example.test \r\n" }, "email"),
      Option.some(EmailAddress.make("ada@example.test")),
    );
    assert.deepEqual(
      extractRespondentEmail({ courriel: "ada@example.test" }, "courriel"),
      Option.some(EmailAddress.make("ada@example.test")),
    );
    assert.isTrue(Option.isNone(extractRespondentEmail({ message: "hi" }, "email")));
    assert.isTrue(Option.isNone(extractRespondentEmail({ email: "   " }, "email")));
    assert.isTrue(
      Option.isNone(extractRespondentEmail({ email: "Ada <ada@example.test>" }, "email")),
    );
    assert.isTrue(
      Option.isNone(
        extractRespondentEmail({ email: "ada@example.test\r\nBcc: victim@example.test" }, "email"),
      ),
    );
  });

  it("blocks sender, Reply-To, case variants, and automated system local parts", () => {
    const sender = EmailAddress.make("forms@rondyr.test");
    const replyTo = Option.some(EmailAddress.make("support@studio.test"));

    assert.deepEqual(
      autoReplyLoopBlockReason(EmailAddress.make("FORMS@rondyr.test"), sender, replyTo),
      Option.some("matches-sender"),
    );
    assert.deepEqual(
      autoReplyLoopBlockReason(EmailAddress.make("Support@Studio.Test"), sender, replyTo),
      Option.some("matches-reply-to"),
    );

    const automated = [
      "mailer-daemon@example.com",
      "Postmaster@example.com",
      "noreply@example.com",
      "no-reply@example.com",
      "donotreply@example.com",
      "do-not-reply@example.com",
      "autoreply@example.com",
      "auto-reply@example.com",
      "bounce@example.com",
      "bounces@example.com",
      "noreply+alerts@example.com",
    ];
    for (const address of automated) {
      assert.deepEqual(
        autoReplyLoopBlockReason(EmailAddress.make(address), sender, replyTo),
        Option.some("automated-address"),
        `Expected ${address} to be blocked`,
      );
    }

    assert.isTrue(
      Option.isNone(
        autoReplyLoopBlockReason(EmailAddress.make("visitor@example.com"), sender, replyTo),
      ),
    );
  });

  it("validates auto-reply settings and returns typed refusals", () => {
    const sender = Option.some(EmailAddress.make("forms@rondyr.test"));
    const base = {
      active: true,
      emailField: "email",
      replyTo: "support@studio.test",
      language: "en" as const,
      subjectTemplate: "Thanks ({{form.name}})",
      bodyTemplate: "Received {{submission.id}}",
    };

    assert.isTrue(Result.isSuccess(parseAutoReplySettings(base, sender)));
    assert.deepEqual(
      parseAutoReplySettings({ ...base, emailField: "__proto__" }, sender),
      Result.fail({ error: "email-field-refused" }),
    );
    assert.deepEqual(
      parseAutoReplySettings({ ...base, emailField: "email\n" }, sender),
      Result.fail({ error: "email-field-refused" }),
    );
    assert.deepEqual(
      parseAutoReplySettings({ ...base, replyTo: "Support <support@studio.test>" }, sender),
      Result.fail({ error: "reply-to-refused", reason: "invalid-address" }),
    );
    assert.deepEqual(
      parseAutoReplySettings({ ...base, replyTo: "FORMS@RONDYR.TEST" }, sender),
      Result.fail({ error: "reply-to-refused", reason: "matches-sender" }),
    );
    assert.deepEqual(
      parseAutoReplySettings({ ...base, bodyTemplate: "Hi {{field.name}}" }, sender),
      Result.fail({ error: "template-refused", field: "body", reason: "unknown-placeholder" }),
    );
  });

  it("produces live preview output with sample data and reports invalid placeholders", () => {
    const valid = previewAutoReply({
      formName: "Studio",
      language: "en",
      subjectTemplate: "Confirmation: {{form.name}}",
      bodyTemplate: "Date: {{submission.received_at}}\nRef: {{submission.id}}",
    });
    assert.deepEqual(valid.subject, Result.succeed("Confirmation: Studio"));
    assert.isTrue(Result.isSuccess(valid.body));
    if (Result.isSuccess(valid.body)) {
      assert.include(valid.body.success, "20 November 2026 at 14:03:00 UTC");
    }

    const invalid = previewAutoReply({
      formName: "Studio",
      language: "en",
      subjectTemplate: "Hi {{field.name}}",
      bodyTemplate: "Hello",
    });
    assert.deepEqual(invalid.subject, Result.fail("unknown-placeholder"));
    assert.deepEqual(invalid.body, Result.succeed("Hello"));
  });
});
