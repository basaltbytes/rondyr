import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { assert, beforeAll, it, vi } from "@effect/vitest";
import { Effect, Layer, Schema } from "effect";
import { SecureRandom } from "effect/crypto";
import { FetchHttpClient, HttpRouter, HttpServer } from "effect/http";

import { testEmailFrom, testOrigin as origin } from "../../../tests/integration/auth-fixture.ts";
import {
  call,
  createInbox,
  fakeAuthentication,
  json,
  signIn,
} from "../../../tests/integration/organization-fixture.ts";
import { autoRepliesLive } from "../adapters/database/auto-replies.ts";
import { organizationDirectoryLive } from "../adapters/database/organization-directory.ts";
import { emailSenderLayer } from "../adapters/email/email-sender.ts";
import {
  autoReplyHeaders,
  AutoReplyRequestError,
  AutoReplySettings,
} from "../../domain/deliveries/auto-reply.ts";
import { EmailAddress, EmailTarget } from "../../domain/deliveries/email.ts";
import { DeliveryRecord, TargetTestResult } from "../../domain/deliveries/history.ts";
import { TargetRequestError } from "../../domain/deliveries/targets.ts";
import { SubmissionId } from "../../domain/submissions/submission.id.ts";
import { NotificationProvider } from "../ports/notification-provider.ts";
import { TestSendLimit } from "../ports/test-send-limit.ts";
import { autoReplyRoutes } from "./auto-reply-routes.ts";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));
const readAutoReply = Schema.decodeUnknownEffect(Schema.NullOr(AutoReplySettings));
const readAutoReplyError = Schema.decodeUnknownEffect(AutoReplyRequestError);
const readTargetError = Schema.decodeUnknownEffect(TargetRequestError);
const readEmailTarget = Schema.decodeUnknownEffect(EmailTarget);
const readTestResult = Schema.decodeUnknownEffect(TargetTestResult);
const readHistory = Schema.decodeUnknownEffect(Schema.Array(DeliveryRecord));
const readAccepted = Schema.decodeUnknownEffect(Schema.Struct({ "submission-id": SubmissionId }));
const Received = Schema.Struct({
  url: Schema.String,
  method: Schema.String,
  headers: Schema.Record(Schema.String, Schema.String),
  body: Schema.String,
});
const ResendEmail = Schema.Struct({
  from: Schema.String,
  to: Schema.Array(Schema.String),
  subject: Schema.String,
  html: Schema.optionalKey(Schema.String),
  text: Schema.String,
  reply_to: Schema.optionalKey(Schema.Array(Schema.String)),
  headers: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
});
const readReceived = Schema.decodeUnknownEffect(Schema.Array(Received));
const readResendEmail = Schema.decodeUnknownEffect(Schema.fromJsonString(ResendEmail));

beforeAll(() => applyD1Migrations(env.DB, env.TEST_MIGRATIONS));

it.live(
  "manages auto-reply settings, sends tests to the admin email with rate limiting, keeps past deliveries when turned off, and fires on acceptance and manual approval only",
  () =>
    Effect.gen(function* () {
      const admin = yield* signIn;
      const inbox = yield* createInbox("Auto-reply routes", admin);
      const form = inbox.forms[0];
      if (form === undefined) return assert.fail("Expected a form");
      const autoReplyPath = `/api/organizations/${inbox.id}/forms/${form.publicId}/auto-reply`;

      // Unconfigured form returns null; testing before saving returns 404.
      const initial = yield* call("GET", autoReplyPath, undefined, admin);
      assert.strictEqual(initial.status, 200);
      const initialBody = yield* json(initial).pipe(Effect.flatMap(readAutoReply));
      assert.isNull(initialBody);
      const missingTest = yield* call("POST", `${autoReplyPath}/test`, undefined, admin);
      assert.strictEqual(missingTest.status, 404);

      // Refusals: invalid emailField, replyTo matching RONDYR_EMAIL_FROM, disallowed placeholders.
      const badField = yield* call(
        "PUT",
        autoReplyPath,
        {
          active: true,
          emailField: "__proto__",
          replyTo: null,
          language: "en",
          subjectTemplate: "Thanks",
          bodyTemplate: "Received",
        },
        admin,
      );
      const badFieldError = yield* json(badField).pipe(Effect.flatMap(readAutoReplyError));
      assert.deepEqual([badField.status, badFieldError], [400, { error: "email-field-refused" }]);

      const badReplyTo = yield* call(
        "PUT",
        autoReplyPath,
        {
          active: true,
          emailField: "email",
          replyTo: testEmailFrom.toUpperCase(),
          language: "en",
          subjectTemplate: "Thanks",
          bodyTemplate: "Received",
        },
        admin,
      );
      const badReplyToError = yield* json(badReplyTo).pipe(Effect.flatMap(readAutoReplyError));
      assert.deepEqual(
        [badReplyTo.status, badReplyToError],
        [400, { error: "reply-to-refused", reason: "matches-sender" }],
      );

      const badTemplate = yield* call(
        "PUT",
        autoReplyPath,
        {
          active: true,
          emailField: "email",
          replyTo: null,
          language: "en",
          subjectTemplate: "Hi {{field.name}}",
          bodyTemplate: "Received",
        },
        admin,
      );
      const badTemplateError = yield* json(badTemplate).pipe(Effect.flatMap(readAutoReplyError));
      assert.deepEqual(
        [badTemplate.status, badTemplateError],
        [400, { error: "template-refused", field: "subject", reason: "unknown-placeholder" }],
      );

      // Save active auto-reply.
      const savedResponse = yield* call(
        "PUT",
        autoReplyPath,
        {
          active: true,
          emailField: "email",
          replyTo: "support@studio.test",
          language: "en",
          subjectTemplate: "Thanks for writing ({{form.name}})",
          bodyTemplate: "Ref: {{submission.id}}",
        },
        admin,
      );
      assert.strictEqual(savedResponse.status, 200);
      const saved = yield* json(savedResponse).pipe(Effect.flatMap(readAutoReply));
      assert.deepEqual(saved, {
        active: true,
        emailField: "email",
        replyTo: EmailAddress.make("support@studio.test"),
        language: "en",
        subjectTemplate: "Thanks for writing ({{form.name}})",
        bodyTemplate: "Ref: {{submission.id}}",
      });

      // Test send goes to the signed-in admin's own account email (from auth_users.email),
      // ignores any caller-supplied body, and rate-limits after 3 sends in a minute.
      const adminEmailRow = yield* Effect.promise(() =>
        env.DB.prepare(
          `SELECT u.email FROM auth_users u
            JOIN organization_members m ON m.user_id = u.id
          WHERE m.organization_id = ? LIMIT 1`,
        )
          .bind(inbox.id)
          .first<{ email: string }>(),
      );
      if (adminEmailRow === null) return assert.fail("Expected admin account email");

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const testRes = yield* call(
          "POST",
          `${autoReplyPath}/test`,
          { to: "attacker@example.test" },
          admin,
        );
        assert.strictEqual(testRes.status, 200);
        const testResult = yield* json(testRes).pipe(Effect.flatMap(readTestResult));
        assert.strictEqual(testResult.outcome, "delivered");
      }
      const fourthTest = yield* call("POST", `${autoReplyPath}/test`, undefined, admin);
      assert.strictEqual(fourthTest.status, 429);
      assert.strictEqual(fourthTest.headers.get("retry-after"), "60");

      const sentToAttacker = yield* Effect.promise(() =>
        env.RESEND_FIXTURE.fetch(
          "https://api.resend.com/__received?recipient=attacker@example.test",
        ).then((r) => r.json()),
      ).pipe(Effect.flatMap(readReceived));
      assert.deepEqual(sentToAttacker, []);

      const sentToAdmin = yield* Effect.promise(() =>
        env.RESEND_FIXTURE.fetch(
          `https://api.resend.com/__received?recipient=${encodeURIComponent(adminEmailRow.email)}`,
        ).then((r) => r.json()),
      ).pipe(Effect.flatMap(readReceived));
      const testMail = yield* Effect.forEach(sentToAdmin, ({ body }) => readResendEmail(body));
      const autoReplyTest = testMail.find((m) => m.subject.startsWith("[Test] Thanks for writing"));
      if (autoReplyTest === undefined) return assert.fail("Expected test auto-reply email");
      assert.notProperty(autoReplyTest, "html");
      assert.deepEqual(autoReplyTest.headers, autoReplyHeaders);
      assert.deepEqual(autoReplyTest.reply_to, ["support@studio.test"]);
      assert.include(autoReplyTest.text, "No visitor received this email.");

      // Auto-reply sends on automatic acceptance, never on quarantine/archive, and sends on manual approval.
      yield* call(
        "PUT",
        `/api/organizations/${inbox.id}/forms/${form.publicId}/honeypot`,
        { field: "_hp" },
        admin,
      );
      const acceptedVisitor = `auto-accepted-${SecureRandom.uuidV4Unsafe().slice(0, 8)}@example.test`;
      const archivedVisitor = `auto-archived-${SecureRandom.uuidV4Unsafe().slice(0, 8)}@example.test`;
      const approvedVisitor = `auto-approved-${SecureRandom.uuidV4Unsafe().slice(0, 8)}@example.test`;

      const acceptedRes = yield* call("POST", `/f/${form.publicId}`, {
        email: acceptedVisitor,
        message: "Automatic acceptance test",
        "fixture-verdict": "accept",
      });
      const { "submission-id": acceptedId } = yield* json(acceptedRes).pipe(
        Effect.flatMap(readAccepted),
      );
      const archivedRes = yield* call("POST", `/f/${form.publicId}`, {
        email: archivedVisitor,
        message: "Quarantined then archived",
        _hp: "bot",
        "fixture-verdict": "accept",
      });
      const { "submission-id": archivedId } = yield* json(archivedRes).pipe(
        Effect.flatMap(readAccepted),
      );
      const approvedRes = yield* call("POST", `/f/${form.publicId}`, {
        email: approvedVisitor,
        message: "Quarantined then approved",
        _hp: "bot",
        "fixture-verdict": "accept",
      });
      const { "submission-id": approvedId } = yield* json(approvedRes).pipe(
        Effect.flatMap(readAccepted),
      );

      // Wait for automatic acceptance auto-reply delivery.
      yield* Effect.promise(() =>
        vi.waitFor(
          () =>
            env.RESEND_FIXTURE.fetch(
              `https://api.resend.com/__received?recipient=${encodeURIComponent(acceptedVisitor)}`,
            )
              .then((r) => r.json())
              .then((entries) => {
                assert.isTrue(Array.isArray(entries) && entries.length === 1);
              }),
          { timeout: 20_000, interval: 100 },
        ),
      );

      // Wait for quarantined submissions to reach inbox, then dismiss one and approve the other.
      yield* Effect.promise(() =>
        vi.waitFor(
          () =>
            env.DB.prepare("SELECT status FROM submission_inbox WHERE submission_id IN (?, ?)")
              .bind(archivedId, approvedId)
              .all<{ status: string }>()
              .then((rows) => {
                assert.lengthOf(rows.results, 2);
                assert.isTrue(rows.results.every((row) => row.status === "quarantined"));
              }),
          { timeout: 20_000, interval: 100 },
        ),
      );

      const dismissRes = yield* call(
        "POST",
        `/api/organizations/${inbox.id}/submissions/${archivedId}/dismiss`,
        undefined,
        admin,
      );
      assert.strictEqual(dismissRes.status, 200);
      const approveRes = yield* call(
        "POST",
        `/api/organizations/${inbox.id}/submissions/${approvedId}/approve`,
        undefined,
        admin,
      );
      assert.strictEqual(approveRes.status, 200);

      // Approved submission gets its auto-reply; archived submission never does.
      yield* Effect.promise(() =>
        vi.waitFor(
          () =>
            env.RESEND_FIXTURE.fetch(
              `https://api.resend.com/__received?recipient=${encodeURIComponent(approvedVisitor)}`,
            )
              .then((r) => r.json())
              .then((entries) => {
                assert.isTrue(Array.isArray(entries) && entries.length === 1);
              }),
          { timeout: 20_000, interval: 100 },
        ),
      );
      const archivedDeliveries = yield* call(
        "GET",
        `/api/organizations/${inbox.id}/submissions/${archivedId}/deliveries`,
        undefined,
        admin,
      ).pipe(Effect.flatMap(json), Effect.flatMap(readHistory));
      assert.deepEqual(archivedDeliveries, []);

      // Turning auto-reply off sets active = 0 and keeps past delivery history intact without PII.
      const disabled = yield* call(
        "PUT",
        autoReplyPath,
        {
          active: false,
          emailField: "email",
          replyTo: null,
          language: "en",
          subjectTemplate: "Thanks for writing ({{form.name}})",
          bodyTemplate: "Ref: {{submission.id}}",
        },
        admin,
      );
      assert.strictEqual(disabled.status, 200);
      const disabledSettings = yield* json(disabled).pipe(Effect.flatMap(readAutoReply));
      assert.isFalse(disabledSettings?.active);

      const history = yield* call(
        "GET",
        `/api/organizations/${inbox.id}/submissions/${acceptedId}/deliveries`,
        undefined,
        admin,
      ).pipe(Effect.flatMap(json), Effect.flatMap(readHistory));
      assert.lengthOf(history, 1);
      const firstDelivery = history[0];
      if (firstDelivery === undefined) return assert.fail("Expected auto-reply delivery record");
      assert.deepEqual(firstDelivery.destination, {
        targetId: firstDelivery.destination.targetId,
        type: "auto-reply",
        emailField: "email",
      });
      const encodedHistory = yield* encodeJson(history);
      assert.notInclude(encodedHistory, acceptedVisitor);

      // Visitor emails and submission text never appear in Worker logs.
      const logs = yield* Effect.promise(() =>
        env.WORKER_LOGS.fetch("https://logs.test").then((r) => r.text()),
      );
      assert.notInclude(logs, acceptedVisitor);
      assert.notInclude(logs, approvedVisitor);
      assert.notInclude(logs, "Automatic acceptance test");
    }),
  45_000,
);

it.live(
  "refuses enabling auto-reply without an email provider while still allowing saving active: false",
  () =>
    Effect.gen(function* () {
      yield* Effect.promise(() =>
        env.DB.batch([
          env.DB.prepare(
            "INSERT INTO auth_users (id, name, email, created_at, updated_at) VALUES ('ar-noprovider-user', 'NoProvider', 'ar-noprovider@example.test', 0, 0)",
          ),
          env.DB.prepare(
            "INSERT INTO organizations (id, name) VALUES ('ar-noprovider-org', 'NoProvider')",
          ),
          env.DB.prepare(
            "INSERT INTO organization_members (organization_id, user_id, role) VALUES ('ar-noprovider-org', 'ar-noprovider-user', 'admin')",
          ),
          env.DB.prepare(
            "INSERT INTO forms (id, organization_id, public_id, name) VALUES ('ar-noprovider-form', 'ar-noprovider-org', 'ar-noprovider', 'NoProvider')",
          ),
        ]),
      );

      const noEmail = emailSenderLayer(Effect.succeed({})).pipe(
        Layer.provide(FetchHttpClient.layer),
      );
      const services = yield* Layer.build(
        Layer.mergeAll(
          fakeAuthentication(() => "ar-noprovider-user"),
          organizationDirectoryLive,
          autoRepliesLive,
          noEmail,
          Layer.succeed(NotificationProvider, {
            send: () => Effect.void,
            sendTest: () => Effect.void,
          }),
          Layer.succeed(TestSendLimit, { admit: () => Effect.succeed(true) }),
        ),
      );
      const { handler, dispose } = HttpRouter.toWebHandler(
        autoReplyRoutes.pipe(Layer.provide(HttpServer.layerServices)),
        { disableLogger: true },
      );

      const put = (active: boolean) =>
        Effect.gen(function* () {
          const body = yield* encodeJson({
            active,
            emailField: "email",
            replyTo: null,
            language: "en",
            subjectTemplate: "Thanks",
            bodyTemplate: "Received",
          });
          return yield* Effect.promise(() =>
            handler(
              new Request(
                new URL(
                  "/api/organizations/ar-noprovider-org/forms/ar-noprovider/auto-reply",
                  origin,
                ),
                {
                  method: "PUT",
                  headers: { "content-type": "application/json", origin },
                  body,
                },
              ),
              services,
            ),
          );
        });

      const refused = yield* put(true);
      const refusedError = yield* json(refused).pipe(Effect.flatMap(readAutoReplyError));
      assert.deepEqual([refused.status, refusedError], [503, { error: "email-provider-missing" }]);

      const disabled = yield* put(false);
      assert.strictEqual(disabled.status, 200);
      const disabledBody = yield* json(disabled).pipe(Effect.flatMap(readAutoReply));
      assert.isFalse(disabledBody?.active);

      yield* Effect.promise(dispose);
    }).pipe(Effect.scoped),
);

it.live(
  "creates, updates, preserves, resets, and validates custom templates on admin email destinations",
  () =>
    Effect.gen(function* () {
      const admin = yield* signIn;
      const inbox = yield* createInbox("Custom email templates API", admin);
      const form = inbox.forms[0];
      if (form === undefined) return assert.fail("Expected a form");
      const targetsPath = `/api/organizations/${inbox.id}/forms/${form.publicId}/targets`;

      // Invalid template on create returns 400 template-refused.
      const refused = yield* call(
        "POST",
        targetsPath,
        {
          type: "email",
          recipients: ["tpl-api@example.test"],
          subjectTemplate: "Bad {{unknown}}",
        },
        admin,
      );
      const refusedError = yield* json(refused).pipe(Effect.flatMap(readTargetError));
      assert.deepEqual(
        [refused.status, refusedError],
        [400, { error: "template-refused", field: "subject", reason: "unknown-placeholder" }],
      );

      // Valid create stores custom templates.
      const created = yield* call(
        "POST",
        targetsPath,
        {
          type: "email",
          recipients: ["tpl-api@example.test"],
          language: "en",
          subjectTemplate: "Custom: {{form.name}}",
          bodyTemplate: "Fields:\r\n{{submission.fields}}",
        },
        admin,
      );
      assert.strictEqual(created.status, 201);
      const target = yield* json(created).pipe(Effect.flatMap(readEmailTarget));
      assert.strictEqual(target.subjectTemplate, "Custom: {{form.name}}");
      assert.strictEqual(target.bodyTemplate, "Fields:\n{{submission.fields}}");

      // PUT omitting template keys keeps stored values.
      const kept = yield* call(
        "PUT",
        `/api/organizations/${inbox.id}/targets/${target.id}/recipients`,
        { recipients: ["tpl-api@example.test"] },
        admin,
      ).pipe(Effect.flatMap(json), Effect.flatMap(readEmailTarget));
      assert.strictEqual(kept.subjectTemplate, "Custom: {{form.name}}");
      assert.strictEqual(kept.bodyTemplate, "Fields:\n{{submission.fields}}");

      // PUT with null resets templates back to default.
      const reset = yield* call(
        "PUT",
        `/api/organizations/${inbox.id}/targets/${target.id}/recipients`,
        { recipients: ["tpl-api@example.test"], subjectTemplate: null, bodyTemplate: null },
        admin,
      ).pipe(Effect.flatMap(json), Effect.flatMap(readEmailTarget));
      assert.isNull(reset.subjectTemplate);
      assert.isNull(reset.bodyTemplate);
    }),
);
