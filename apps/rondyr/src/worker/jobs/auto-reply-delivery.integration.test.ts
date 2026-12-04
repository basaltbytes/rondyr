import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { assert, beforeAll, it } from "@effect/vitest";
import { Clock, DateTime, Effect, Layer, Option, Redacted, Result, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";

import { testSecretsKey } from "../../../tests/integration/auth-fixture.ts";
import { confirmRecipients } from "../../../tests/integration/recipient-fixture.ts";
import { secretCipherLayer } from "../adapters/crypto/secret-cipher.ts";
import { autoRepliesLive } from "../adapters/database/auto-replies.ts";
import { deliveryStoreLive } from "../adapters/database/delivery-store.ts";
import { notificationTargetsLive } from "../adapters/database/notification-targets.ts";
import { recipientConfirmationsLive } from "../adapters/database/recipient-confirmations.ts";
import { emailSenderLayer, type EmailEnvironment } from "../adapters/email/email-sender.ts";
import { notificationProvidersLive } from "../adapters/notifications/notification-providers.ts";
import { autoReplyHeaders } from "../../domain/deliveries/auto-reply.ts";
import { DeliveryId, DeliveryStatus } from "../../domain/deliveries/delivery.ts";
import { EmailAddress, parseEmailRecipients } from "../../domain/deliveries/email.ts";
import { parseWebhookUrl } from "../../domain/deliveries/webhook-destination.ts";
import { WebhookPayload } from "../../domain/deliveries/webhook.ts";
import { DeliveryScheduler } from "../../domain/submissions/delivery-scheduler.external.ts";
import { SubmissionFields } from "../../domain/submissions/submission-fields.ts";
import { OrganizationId, SubmissionId, UserId } from "../../domain/submissions/submission.id.ts";
import { AutoReplies } from "../ports/auto-replies.ts";
import { DeliveryQueue } from "../ports/delivery-queue.ts";
import { NotificationTargets, type FormScope } from "../ports/notification-targets.ts";
import { consumeDeliveries, deliverySchedulerLive } from "./delivery-outbox.ts";

const apiKey = "re_auto_reply_delivery_test_key";
const sender = EmailAddress.make("forms@rondyr.test");
const configured: EmailEnvironment = {
  RESEND_API_KEY: Redacted.make(apiKey),
  RONDYR_EMAIL_FROM: sender,
};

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
const CloudflareEmail = Schema.Struct({
  from: Schema.String,
  to: Schema.Array(Schema.String),
  subject: Schema.String,
  html: Schema.optionalKey(Schema.String),
  text: Schema.String,
  replyTo: Schema.optionalKey(Schema.String),
  headers: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
});
const DeliveryRow = Schema.Struct({
  id: DeliveryId,
  status: DeliveryStatus,
  attempt_count: Schema.Int,
  last_error: Schema.NullOr(Schema.String),
});

const readReceived = Schema.decodeUnknownEffect(Schema.Array(Received));
const readResendEmail = Schema.decodeUnknownEffect(Schema.fromJsonString(ResendEmail));
const readCloudflareEmails = Schema.decodeUnknownEffect(Schema.Array(CloudflareEmail));
const readDeliveries = Schema.decodeUnknownEffect(Schema.Array(DeliveryRow));
const readWebhookPayload = Schema.decodeUnknownEffect(Schema.fromJsonString(WebhookPayload));
const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));
const encodeFields = Schema.encodeEffect(Schema.fromJsonString(SubmissionFields));

beforeAll(() => applyD1Migrations(env.DB, env.TEST_MIGRATIONS));

const cipher = secretCipherLayer(Effect.succeedSome(Redacted.make(testSecretsKey)));
const outboundFetch: typeof globalThis.fetch = (input, init) =>
  env.WEBHOOK_RECEIVER.fetch(input, init);

function services(email: EmailEnvironment) {
  const queue = Layer.succeed(DeliveryQueue, { send: () => Effect.void });
  const stored = Layer.mergeAll(deliveryStoreLive, queue);
  const emailSender = emailSenderLayer(Effect.succeed(email)).pipe(
    Layer.provide(FetchHttpClient.layer),
  );
  return Layer.mergeAll(
    stored,
    autoRepliesLive,
    deliverySchedulerLive.pipe(Layer.provide(stored)),
    Layer.mergeAll(notificationProvidersLive, notificationTargetsLive).pipe(
      Layer.provide(
        Layer.mergeAll(cipher, emailSender, recipientConfirmationsLive, autoRepliesLive),
      ),
    ),
    Layer.succeed(FetchHttpClient.Fetch, outboundFetch),
  );
}

function cloudflareServices() {
  const binding = env.CLOUDFLARE_EMAIL;
  if (binding === undefined) return assert.fail("Expected the Cloudflare Email Sending fixture");
  return services({
    RONDYR_EMAIL_PROVIDER: "cloudflare",
    RONDYR_EMAIL_FROM: sender,
    CLOUDFLARE_EMAIL: binding,
  });
}

const withServices = <A, E, R>(layer: Layer.Layer<R>, scenario: Effect.Effect<A, E, R>) =>
  Effect.flatMap(Layer.build(layer), (built) => Effect.provideContext(scenario, built));

const seedForm = Effect.fnUntraced(function* (
  name: string,
  submissionId: SubmissionId,
  fields: typeof SubmissionFields.Type,
  dailyAutoReplyLimit = 100,
) {
  const stored = yield* encodeFields(fields);
  yield* Effect.promise(() =>
    env.DB.batch([
      env.DB.prepare(
        "INSERT INTO auth_users (id, name, email, created_at, updated_at) VALUES (?1, ?1, ?2, 0, 0)",
      ).bind(`${name}-user`, `${name}@example.test`),
      env.DB.prepare(
        "INSERT INTO organizations (id, name, daily_auto_reply_limit) VALUES (?, ?, ?)",
      ).bind(`${name}-org`, name, dailyAutoReplyLimit),
      env.DB.prepare(
        "INSERT INTO organization_members (organization_id, user_id, role) VALUES (?, ?, 'admin')",
      ).bind(`${name}-org`, `${name}-user`),
      env.DB.prepare(
        "INSERT INTO forms (id, organization_id, public_id, name) VALUES (?, ?, ?, ?)",
      ).bind(`${name}-form`, `${name}-org`, name, `Form ${name}`),
      env.DB.prepare(
        "INSERT INTO submissions (id, organization_id, form_id, fields, received_at) VALUES (?, ?, ?, ?, 0)",
      ).bind(submissionId, `${name}-org`, `${name}-form`, stored),
    ]),
  );
  return {
    userId: UserId.make(`${name}-user`),
    organizationId: OrganizationId.make(`${name}-org`),
    formPublicId: name,
  } satisfies FormScope;
});

const insertSubmission = Effect.fnUntraced(function* (
  name: string,
  submissionId: SubmissionId,
  fields: typeof SubmissionFields.Type,
) {
  const stored = yield* encodeFields(fields);
  yield* Effect.promise(() =>
    env.DB.prepare(
      "INSERT INTO submissions (id, organization_id, form_id, fields, received_at) VALUES (?, ?, ?, ?, 0)",
    )
      .bind(submissionId, `${name}-org`, `${name}-form`, stored)
      .run(),
  );
});

const recipientsOf = (addresses: ReadonlyArray<string>) =>
  Result.match(parseEmailRecipients(addresses), {
    onSuccess: (recipients) => recipients,
    onFailure: (reason) => assert.fail(`${addresses.join(", ")} is refused: ${reason}`),
  });

const deliverAccepted = Effect.fnUntraced(function* (form: FormScope, submissionId: SubmissionId) {
  const scheduler = yield* DeliveryScheduler;
  const acceptedAt = yield* Clock.currentTimeMillis;
  yield* scheduler.schedule({ submissionId, organizationId: form.organizationId, acceptedAt });
});

const deliveriesOf = Effect.fnUntraced(function* (submissionId: string) {
  const rows = yield* Effect.promise(() =>
    env.DB.prepare(
      `SELECT d.id, d.status, d.attempt_count, d.last_error FROM deliveries d
        JOIN notification_targets t ON t.id = d.target_id
      WHERE d.submission_id = ? ORDER BY t.type`,
    )
      .bind(submissionId)
      .all(),
  );
  return yield* readDeliveries(rows.results);
});

const consume = Effect.fnUntraced(function* (submissionId: string) {
  const rows = yield* deliveriesOf(submissionId);
  const messages = rows.map(({ id }, index): Message => ({
    id: `message-${index}`,
    timestamp: DateTime.toDateUtc(DateTime.makeUnsafe(0)),
    attempts: 1,
    body: { deliveryId: id },
    ack: () => {},
    retry: () => {},
  }));
  yield* consumeDeliveries({
    queue: "rondyr-delivery",
    messages,
    metadata: { metrics: { backlogCount: 0, backlogBytes: 0 } },
    ackAll: () => {},
    retryAll: () => {},
  });
  return yield* deliveriesOf(submissionId);
});

const resendSentTo = Effect.fnUntraced(function* (recipient: string) {
  const response = yield* Effect.promise(() =>
    env.RESEND_FIXTURE.fetch(
      `https://api.resend.com/__received?recipient=${encodeURIComponent(recipient)}`,
    ),
  );
  const json = yield* Effect.promise(() => response.json());
  return yield* readReceived(json);
});

const cloudflareSentTo = Effect.fnUntraced(function* (recipient: string) {
  const response = yield* Effect.promise(() =>
    env.CLOUDFLARE_EMAIL_FIXTURE.fetch(
      `https://email.test/__received?recipient=${encodeURIComponent(recipient)}`,
    ),
  );
  const json = yield* Effect.promise(() => response.json());
  return yield* readCloudflareEmails(json);
});

it.effect(
  "renders custom admin email templates safely on Resend and Cloudflare without headers or header injection",
  () => {
    const resendSub = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b01");
    const cfSub = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b02");
    const fields = {
      email: "visitor@example.test",
      name: "Ada\r\nBcc: attacker@example.test",
      message: "Literal {{form.name}} line 1\r\nline 2",
    };

    const runResend = withServices(
      services(configured),
      Effect.gen(function* () {
        const form = yield* seedForm("custom-resend", resendSub, fields);
        const targets = yield* NotificationTargets;
        yield* targets.createEmail(form, recipientsOf(["custom-admin@example.test"]), "en", {
          subjectTemplate: "[{{form.name}}] {{field.name}}",
          bodyTemplate:
            "Submission {{submission.id}} / {{delivery.id}}\nAt {{submission.received_at}}\n\n{{submission.fields}}",
        });
        yield* confirmRecipients(form.organizationId, ["custom-admin@example.test"]);
        yield* deliverAccepted(form, resendSub);
        const [row] = yield* consume(resendSub);
        assert.strictEqual(row?.status, "delivered");

        const [request] = yield* resendSentTo("custom-admin@example.test");
        if (request === undefined) return assert.fail("Expected Resend request");
        const email = yield* readResendEmail(request.body);
        assert.strictEqual(email.subject, "[Form custom-resend] Ada Bcc: attacker@example.test");
        assert.notProperty(email, "html");
        assert.notProperty(email, "headers");
        assert.deepEqual(email.reply_to, ["visitor@example.test"]);
        assert.include(email.text, `Submission ${resendSub} / ${row?.id ?? ""}`);
        assert.include(email.text, "At 1 January 1970 at 00:00:00 UTC");
        assert.include(email.text, "Literal {{form.name}} line 1\nline 2");
        assert.notInclude(email.text, "\r");
      }),
    );

    const runCloudflare = withServices(
      cloudflareServices(),
      Effect.gen(function* () {
        const form = yield* seedForm("custom-cf", cfSub, fields);
        const targets = yield* NotificationTargets;
        yield* targets.createEmail(form, recipientsOf(["custom-cf-admin@example.test"]), "fr", {
          subjectTemplate: "[{{form.name}}] {{field.name}}",
          bodyTemplate: "Message de {{field.name}} ({{delivery.id}}) : {{field.message}}",
        });
        yield* confirmRecipients(form.organizationId, ["custom-cf-admin@example.test"]);
        yield* deliverAccepted(form, cfSub);
        const [row] = yield* consume(cfSub);
        assert.strictEqual(row?.status, "delivered");

        const [email] = yield* cloudflareSentTo("custom-cf-admin@example.test");
        if (email === undefined) return assert.fail("Expected Cloudflare email");
        assert.strictEqual(email.subject, "[Form custom-cf] Ada Bcc: attacker@example.test");
        assert.notProperty(email, "html");
        assert.notProperty(email, "headers");
        assert.strictEqual(
          email.text,
          `Message de Ada\nBcc: attacker@example.test (${row?.id ?? ""}) : Literal {{form.name}} line 1\nline 2`,
        );
      }),
    );

    return Effect.gen(function* () {
      yield* runResend;
      yield* runCloudflare;
    });
  },
);

it.effect(
  "sends auto-replies with RFC 3834 headers on Resend and Cloudflare, and skips invalid/missing email fields without creating deliveries",
  () => {
    const resendSub = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b10");
    const invalidSub = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b11");
    const cfSub = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b12");

    const runResend = withServices(
      services(configured),
      Effect.gen(function* () {
        const form = yield* seedForm("ar-resend", resendSub, {
          email: "  ar-visitor@example.test  ",
          message: "Hello!",
        });
        yield* insertSubmission("ar-resend", invalidSub, {
          email: "not-a-valid-address",
          message: "No valid email",
        });
        const autoReplies = yield* AutoReplies;
        yield* autoReplies.save(form, {
          active: true,
          emailField: "email",
          replyTo: EmailAddress.make("support@studio.test"),
          language: "en",
          subjectTemplate: "Received: {{form.name}}",
          bodyTemplate: "Thanks! Ref {{submission.id}} at {{submission.received_at}}",
        });

        yield* deliverAccepted(form, resendSub);
        const [row] = yield* consume(resendSub);
        assert.strictEqual(row?.status, "delivered");

        const [request] = yield* resendSentTo("ar-visitor@example.test");
        if (request === undefined) return assert.fail("Expected Resend auto-reply");
        const email = yield* readResendEmail(request.body);
        assert.deepEqual(email.to, ["ar-visitor@example.test"]);
        assert.deepEqual(email.reply_to, ["support@studio.test"]);
        assert.strictEqual(email.subject, "Received: Form ar-resend");
        assert.strictEqual(
          email.text,
          `Thanks! Ref ${resendSub} at 1 January 1970 at 00:00:00 UTC`,
        );
        assert.notProperty(email, "html");
        assert.deepEqual(email.headers, autoReplyHeaders);

        // Missing or invalid email field skips creating any delivery row.
        yield* deliverAccepted(form, invalidSub);
        const skippedRows = yield* deliveriesOf(invalidSub);
        assert.deepEqual(skippedRows, []);
      }),
    );

    const runCloudflare = withServices(
      cloudflareServices(),
      Effect.gen(function* () {
        const form = yield* seedForm("ar-cf", cfSub, {
          courriel: "ar-cf-visitor@example.test",
          message: "Bonjour",
        });
        const autoReplies = yield* AutoReplies;
        yield* autoReplies.save(form, {
          active: true,
          emailField: "courriel",
          replyTo: null,
          language: "fr",
          subjectTemplate: "Reçu : {{form.name}}",
          bodyTemplate: "Merci ({{submission.id}})",
        });

        yield* deliverAccepted(form, cfSub);
        const [row] = yield* consume(cfSub);
        assert.strictEqual(row?.status, "delivered");

        const [email] = yield* cloudflareSentTo("ar-cf-visitor@example.test");
        if (email === undefined) return assert.fail("Expected Cloudflare auto-reply");
        assert.deepEqual(email.to, ["ar-cf-visitor@example.test"]);
        assert.notProperty(email, "replyTo");
        assert.notProperty(email, "html");
        assert.deepEqual(email.headers, autoReplyHeaders);
        assert.strictEqual(email.subject, "Reçu : Form ar-cf");
        assert.strictEqual(email.text, `Merci (${cfSub})`);
      }),
    );

    return Effect.gen(function* () {
      yield* runResend;
      yield* runCloudflare;
    });
  },
);

it.effect(
  "preserves byte-for-byte identical subject and text across retries after template and form-name edits without double-counting auto_reply_sends",
  () => {
    const submissionId = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b20");
    return withServices(
      services(configured),
      Effect.gen(function* () {
        const form = yield* seedForm("snapshot-retry", submissionId, {
          email: "once-500@snapshot.example.test",
          message: "Question about classes",
        });
        const targets = yield* NotificationTargets;
        const autoReplies = yield* AutoReplies;

        const adminTarget = yield* targets.createEmail(
          form,
          recipientsOf(["once-429@snapshot.example.test"]),
          "en",
          {
            subjectTemplate: "Original admin: {{form.name}}",
            bodyTemplate: "Original admin body: {{field.message}}",
          },
        );
        yield* confirmRecipients(form.organizationId, ["once-429@snapshot.example.test"]);

        yield* autoReplies.save(form, {
          active: true,
          emailField: "email",
          replyTo: null,
          language: "en",
          subjectTemplate: "Original auto-reply: {{form.name}}",
          bodyTemplate: "Original auto-reply body ({{submission.id}})",
        });

        yield* deliverAccepted(form, submissionId);
        // Attempt 1 fails transiently with 500 (auto-reply) and 429 (admin email).
        const firstRows = yield* consume(submissionId);
        assert.deepEqual(
          firstRows.map(({ status }) => status),
          ["retrying", "retrying"],
        );

        // Edit both templates, change language, and rename the form before attempt 2.
        yield* targets.replaceRecipients(
          { userId: form.userId, organizationId: form.organizationId, targetId: adminTarget.id },
          recipientsOf(["once-429@snapshot.example.test"]),
          "fr",
          {
            subjectTemplate: "Edited admin: {{form.name}}",
            bodyTemplate: "Edited admin body",
          },
        );
        yield* autoReplies.save(form, {
          active: true,
          emailField: "email",
          replyTo: EmailAddress.make("changed@studio.test"),
          language: "fr",
          subjectTemplate: "Edited auto-reply: {{form.name}}",
          bodyTemplate: "Edited auto-reply body",
        });
        yield* Effect.promise(() =>
          env.DB.prepare(
            "UPDATE forms SET name = 'Renamed Form' WHERE id = 'snapshot-retry-form'",
          ).run(),
        );

        yield* TestClock.adjust("1 minute");
        const secondRows = yield* consume(submissionId);
        assert.deepEqual(
          secondRows.map(({ status, attempt_count }) => [status, attempt_count]),
          [
            ["delivered", 2],
            ["delivered", 2],
          ],
        );

        // Both attempts for admin email and auto-reply are byte-for-byte identical under the same Idempotency-Key.
        for (const recipient of [
          "once-429@snapshot.example.test",
          "once-500@snapshot.example.test",
        ]) {
          const requests = yield* resendSentTo(recipient);
          assert.lengthOf(requests, 2);
          assert.strictEqual(
            requests[1]?.headers["idempotency-key"],
            requests[0]?.headers["idempotency-key"],
          );
          assert.strictEqual(requests[1]?.body, requests[0]?.body);
        }

        // auto_reply_sends counted the retried delivery exactly once.
        const count = yield* Effect.promise(() =>
          env.DB.prepare("SELECT COUNT(*) AS count FROM auto_reply_sends WHERE organization_id = ?")
            .bind(form.organizationId)
            .first<number>("count"),
        );
        assert.strictEqual(count, 1);
      }),
    );
  },
);

it.effect(
  "enforces loop guards, instance-wide per-recipient daily cap, and per-organization daily cap without leaking PII",
  () =>
    withServices(
      services(configured),
      Effect.gen(function* () {
        // 1. Loop guards: sender, replyTo, and automated local part fail permanently without calling Resend.
        const loopSub1 = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b31");
        const loopSub2 = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b32");
        const loopSub3 = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b33");
        const loopForm = yield* seedForm("loop-guard", loopSub1, {
          email: "FORMS@rondyr.test",
          message: "secret visitor body 1",
        });
        yield* insertSubmission("loop-guard", loopSub2, {
          email: "Support@Loop.Test",
          message: "secret visitor body 2",
        });
        yield* insertSubmission("loop-guard", loopSub3, {
          email: "noreply@external.test",
          message: "secret visitor body 3",
        });
        const autoReplies = yield* AutoReplies;
        yield* autoReplies.save(loopForm, {
          active: true,
          emailField: "email",
          replyTo: EmailAddress.make("support@loop.test"),
          language: "en",
          subjectTemplate: "Thanks",
          bodyTemplate: "Received",
        });

        for (const subId of [loopSub1, loopSub2, loopSub3]) {
          yield* deliverAccepted(loopForm, subId);
          const [row] = yield* consume(subId);
          assert.strictEqual(row?.status, "failed");
          assert.strictEqual(row?.attempt_count, 1);
          assert.notInclude(row?.last_error ?? "", "@");
          assert.notInclude(row?.last_error ?? "", "secret visitor body");
        }
        const sentToSender = yield* resendSentTo("FORMS@rondyr.test");
        const sentToReplyTo = yield* resendSentTo("Support@Loop.Test");
        const sentToNoreply = yield* resendSentTo("noreply@external.test");
        assert.deepEqual(sentToSender, []);
        assert.deepEqual(sentToReplyTo, []);
        assert.deepEqual(sentToNoreply, []);

        // 2. Instance-wide per-recipient daily cap (3/day across organizations).
        const sharedRecipient = "capped-visitor@example.test";
        const orgA1 = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b41");
        const orgA2 = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b42");
        const orgB1 = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b43");
        const orgB2 = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b44");

        const formA = yield* seedForm("cap-org-a", orgA1, {
          email: sharedRecipient,
          message: "msg 1",
        });
        yield* insertSubmission("cap-org-a", orgA2, {
          email: sharedRecipient.toUpperCase(),
          message: "msg 2",
        });
        const formB = yield* seedForm("cap-org-b", orgB1, {
          email: sharedRecipient,
          message: "msg 3",
        });
        yield* insertSubmission("cap-org-b", orgB2, {
          email: sharedRecipient,
          message: "msg 4",
        });
        for (const form of [formA, formB]) {
          yield* autoReplies.save(form, {
            active: true,
            emailField: "email",
            replyTo: null,
            language: "en",
            subjectTemplate: "Thanks",
            bodyTemplate: "Received",
          });
        }

        for (const [form, subId] of [
          [formA, orgA1],
          [formA, orgA2],
          [formB, orgB1],
        ] as const) {
          yield* deliverAccepted(form, subId);
          const [row] = yield* consume(subId);
          assert.strictEqual(row?.status, "delivered");
        }
        yield* deliverAccepted(formB, orgB2);
        const [fourth] = yield* consume(orgB2);
        assert.strictEqual(fourth?.status, "failed");
        assert.strictEqual(
          fourth?.last_error,
          "Daily auto-reply limit reached for this recipient address.",
        );

        // auto_reply_sends stores only recipient_hash, never the visitor's email address.
        const storedSends = yield* Effect.promise(() =>
          env.DB.prepare(
            "SELECT recipient_hash FROM auto_reply_sends WHERE organization_id IN (?, ?)",
          )
            .bind(formA.organizationId, formB.organizationId)
            .all(),
        );
        assert.lengthOf(storedSends.results, 3);
        const encodedSends = yield* encodeJson(storedSends.results);
        assert.notInclude(encodedSends, sharedRecipient);

        // 3. Per-organization daily cap (including limit = 0).
        const orgCapSub1 = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b51");
        const orgCapSub2 = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b52");
        const orgZeroSub = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b53");
        const orgCapForm = yield* seedForm(
          "org-cap",
          orgCapSub1,
          { email: "first-org-cap@example.test", message: "hello" },
          1,
        );
        yield* insertSubmission("org-cap", orgCapSub2, {
          email: "second-org-cap@example.test",
          message: "hello again",
        });
        const orgZeroForm = yield* seedForm(
          "org-zero",
          orgZeroSub,
          { email: "zero-org-cap@example.test", message: "blocked" },
          0,
        );
        for (const form of [orgCapForm, orgZeroForm]) {
          yield* autoReplies.save(form, {
            active: true,
            emailField: "email",
            replyTo: null,
            language: "en",
            subjectTemplate: "Thanks",
            bodyTemplate: "Received",
          });
        }

        yield* deliverAccepted(orgCapForm, orgCapSub1);
        assert.strictEqual((yield* consume(orgCapSub1))[0]?.status, "delivered");

        yield* deliverAccepted(orgCapForm, orgCapSub2);
        const [overOrgCap] = yield* consume(orgCapSub2);
        assert.strictEqual(overOrgCap?.status, "failed");
        assert.strictEqual(
          overOrgCap?.last_error,
          "Daily auto-reply limit reached for this organization.",
        );

        yield* deliverAccepted(orgZeroForm, orgZeroSub);
        const [zeroCap] = yield* consume(orgZeroSub);
        assert.strictEqual(zeroCap?.status, "failed");
        assert.strictEqual(
          zeroCap?.last_error,
          "Daily auto-reply limit reached for this organization.",
        );
      }),
    ),
);

it.effect(
  "sets autoReplyScheduled on webhook payloads only when a core auto-reply delivery was scheduled",
  () => {
    const withAutoReplySub = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b61");
    const withoutEmailSub = SubmissionId.make("7a1d2e3f-4051-4263-9b7c-8d9e0f1a2b62");
    return withServices(
      services(configured),
      Effect.gen(function* () {
        const form = yield* seedForm("webhook-signal", withAutoReplySub, {
          email: "signal-visitor@example.test",
          message: "With email",
        });
        yield* insertSubmission("webhook-signal", withoutEmailSub, {
          message: "Without email",
        });
        const targets = yield* NotificationTargets;
        const autoReplies = yield* AutoReplies;
        const url = Result.getOrElse(
          parseWebhookUrl("https://hooks.example.com/t/ar-signal/ok", Option.none()),
          () => assert.fail("Expected valid webhook URL"),
        );
        yield* targets.createWebhook(form, url);
        yield* autoReplies.save(form, {
          active: true,
          emailField: "email",
          replyTo: null,
          language: "en",
          subjectTemplate: "Thanks",
          bodyTemplate: "Received",
        });

        yield* deliverAccepted(form, withAutoReplySub);
        yield* consume(withAutoReplySub);
        yield* deliverAccepted(form, withoutEmailSub);
        yield* consume(withoutEmailSub);

        const response = yield* Effect.promise(() =>
          env.WEBHOOK_RECEIVER.fetch("https://receiver.test/__received?prefix=/t/ar-signal/"),
        );
        const received = yield* Effect.promise(() => response.json()).pipe(
          Effect.flatMap(readReceived),
        );
        assert.lengthOf(received, 2);
        const payloads = yield* Effect.forEach(received, (entry) => readWebhookPayload(entry.body));
        const withEmailPayload = payloads.find((p) => p.submission.id === withAutoReplySub);
        const withoutEmailPayload = payloads.find((p) => p.submission.id === withoutEmailSub);
        assert.strictEqual(withEmailPayload?.autoReplyScheduled, true);
        assert.strictEqual(withoutEmailPayload?.autoReplyScheduled, undefined);
      }),
    );
  },
);
