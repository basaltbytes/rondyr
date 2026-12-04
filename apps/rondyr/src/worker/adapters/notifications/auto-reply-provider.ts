import { Clock, Effect, Option, Result, Schema } from "effect";
import { Hex } from "effect/encoding";

import {
  autoReplyLoopBlockReason,
  extractRespondentEmail,
  renderAutoReplyEmail,
  renderTestAutoReplyEmail,
  type AutoReplyLoopBlockReason,
} from "../../../domain/deliveries/auto-reply.ts";
import { EmailRecipients } from "../../../domain/deliveries/email.ts";
import { SubmissionId } from "../../../domain/submissions/submission.id.ts";
import { AutoReplies } from "../../ports/auto-replies.ts";
import { EmailSender } from "../../ports/email-sender.ts";
import {
  NotificationFailed,
  type Notification,
  type NotificationProvider,
  type TestNotification,
} from "../../ports/notification-provider.ts";
import { AutoReplyConfiguration } from "./auto-reply-configuration.ts";

const decodeConfiguration = Schema.decodeUnknownEffect(AutoReplyConfiguration);
const encoder = new TextEncoder();

function permanent(summary: string) {
  return NotificationFailed.make({ retryable: false, summary });
}

function retryable(summary: string) {
  return NotificationFailed.make({ retryable: true, summary });
}

const notConfigured =
  "Email is not configured on this stage. Check the email provider and RONDYR_EMAIL_FROM.";

const recipientLimitSummary = "Daily auto-reply limit reached for this recipient address.";
const organizationLimitSummary = "Daily auto-reply limit reached for this organization.";

function loopBlockSummary(reason: AutoReplyLoopBlockReason): string {
  switch (reason) {
    case "matches-sender":
      return "Auto-reply blocked because the respondent address matches the sender address.";
    case "matches-reply-to":
      return "Auto-reply blocked because the respondent address matches the Reply-To address.";
    case "automated-address":
      return "Auto-reply blocked for an automated or system email address.";
  }
}

const sha256Hex = Effect.fnUntraced(function* (input: string) {
  const digest = yield* Effect.promise(() =>
    crypto.subtle.digest("SHA-256", encoder.encode(input)),
  );
  return Hex.encode(new Uint8Array(digest));
});

/**
 * Sends a plain-text respondent auto-reply with RFC 3834 headers, enforcing
 * loop guards and atomic daily quotas per recipient and per organization.
 */
export const autoReplyProvider = Effect.gen(function* () {
  const email = yield* EmailSender;
  const autoReplies = yield* AutoReplies;

  const send = Effect.fn("AutoReplyProvider.send")(function* (notification: Notification) {
    yield* Effect.annotateCurrentSpan({
      deliveryId: notification.deliveryId,
      targetId: notification.target.id,
    });

    const snapshot =
      notification.renderSnapshot?.type === "auto-reply" ? notification.renderSnapshot : null;
    const inputs =
      snapshot !== null
        ? {
            formName: snapshot.formName,
            emailField: snapshot.emailField,
            replyTo: snapshot.replyTo,
            language: snapshot.language,
            subjectTemplate: snapshot.subjectTemplate,
            bodyTemplate: snapshot.bodyTemplate,
          }
        : yield* decodeConfiguration(notification.target.configuration).pipe(
            Effect.mapBoth({
              onSuccess: (configuration) => ({
                formName: notification.submission.formName,
                emailField: configuration.emailField,
                replyTo: configuration.replyTo ?? null,
                language: configuration.language,
                subjectTemplate: configuration.subjectTemplate,
                bodyTemplate: configuration.bodyTemplate,
              }),
              onFailure: () => permanent("The auto-reply configuration is invalid."),
            }),
          );

    const from = yield* email.sender.pipe(Effect.mapError(() => permanent(notConfigured)));
    const respondent = extractRespondentEmail(notification.fields, inputs.emailField);
    if (Option.isNone(respondent)) {
      return yield* permanent("The submission has no valid respondent email address.");
    }

    const blocked = autoReplyLoopBlockReason(
      respondent.value,
      from,
      Option.fromNullOr(inputs.replyTo),
    );
    if (Option.isSome(blocked)) {
      return yield* permanent(loopBlockSummary(blocked.value));
    }

    const rendered = renderAutoReplyEmail({
      formName: inputs.formName,
      receivedAt: notification.submission.receivedAt,
      submissionId: notification.submission.id,
      language: inputs.language,
      subjectTemplate: inputs.subjectTemplate,
      bodyTemplate: inputs.bodyTemplate,
      replyTo: inputs.replyTo,
    });
    if (Result.isFailure(rendered)) {
      return yield* permanent("The auto-reply template is invalid.");
    }

    const now = yield* Clock.currentTimeMillis;
    const recipientHash = yield* sha256Hex(respondent.value.toLowerCase());
    const reservation = yield* autoReplies
      .reserveSend({
        deliveryId: notification.deliveryId,
        organizationId: notification.target.organizationId,
        recipientHash,
        now,
      })
      .pipe(Effect.mapError(() => retryable("Rondyr could not check the daily auto-reply quota.")));
    if (reservation === "recipient-limit") {
      return yield* permanent(recipientLimitSummary);
    }
    if (reservation === "organization-limit") {
      return yield* permanent(organizationLimitSummary);
    }

    yield* email
      .send({
        from,
        to: EmailRecipients.make([respondent.value]),
        replyTo: rendered.success.replyTo,
        subject: rendered.success.subject,
        text: rendered.success.text,
        headers: rendered.success.headers,
        idempotencyKey: notification.deliveryId,
      })
      .pipe(
        Effect.catchTags({
          EmailRejected: ({ summary }) => Effect.fail(permanent(summary)),
          EmailUnavailable: ({ summary }) => Effect.fail(retryable(summary)),
          EmailProviderMissing: () => Effect.fail(permanent(notConfigured)),
        }),
      );
  });

  const sendTest = Effect.fn("AutoReplyProvider.sendTest")(function* (test: TestNotification) {
    yield* Effect.annotateCurrentSpan({ testId: test.testId, targetId: test.target.id });
    if (test.recipient === undefined) {
      return yield* permanent("No account email address is available for the test.");
    }
    const configuration = yield* decodeConfiguration(test.target.configuration).pipe(
      Effect.mapError(() => permanent("The auto-reply configuration is invalid.")),
    );
    const from = yield* email.sender.pipe(Effect.mapError(() => permanent(notConfigured)));
    const now = yield* Clock.currentTimeMillis;
    const rendered = renderTestAutoReplyEmail({
      formName: test.form.name,
      receivedAt: now,
      submissionId: SubmissionId.make(test.testId),
      language: configuration.language,
      subjectTemplate: configuration.subjectTemplate,
      bodyTemplate: configuration.bodyTemplate,
      replyTo: configuration.replyTo ?? null,
    });
    if (Result.isFailure(rendered)) {
      return yield* permanent("The auto-reply template is invalid.");
    }
    yield* email
      .send({
        from,
        to: EmailRecipients.make([test.recipient]),
        replyTo: rendered.success.replyTo,
        subject: rendered.success.subject,
        text: rendered.success.text,
        headers: rendered.success.headers,
        idempotencyKey: test.testId,
      })
      .pipe(
        Effect.catchTags({
          EmailRejected: ({ summary }) => Effect.fail(permanent(summary)),
          EmailUnavailable: ({ summary }) => Effect.fail(retryable(summary)),
          EmailProviderMissing: () => Effect.fail(permanent(notConfigured)),
        }),
      );
  });

  return { send, sendTest } satisfies NotificationProvider["Service"];
});
