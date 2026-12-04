import { ByteSize, Effect, Layer, Option, Result, Schema } from "effect";
import {
  HttpIncomingMessage,
  HttpRouter,
  HttpServerRequest,
  HttpServerResponse,
} from "effect/http";

import {
  AutoReplyRequestError,
  AutoReplySettings,
  parseAutoReplySettings,
  SaveAutoReply,
} from "../../domain/deliveries/auto-reply.ts";
import type { EmailAddress } from "../../domain/deliveries/email.ts";
import { TargetTestResult } from "../../domain/deliveries/history.ts";
import { OrganizationId } from "../../domain/submissions/submission.id.ts";
import { sendTestNotification } from "../jobs/delivery-outbox.ts";
import { AutoReplies } from "../ports/auto-replies.ts";
import { EmailSender } from "../ports/email-sender.ts";
import { TestSendLimit } from "../ports/test-send-limit.ts";
import { authorize } from "./organization-access.ts";
import { testConcurrencyGuard, TestLimited } from "./test-lock.ts";

const FormPath = Schema.Struct({
  organizationId: OrganizationId,
  publicId: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(128)),
});

const jsonOptions = { headers: { "cache-control": "no-store" } };
const settingsJson = HttpServerResponse.schemaJson(AutoReplySettings);
const maybeSettingsJson = HttpServerResponse.schemaJson(Schema.NullOr(AutoReplySettings));
const testJson = HttpServerResponse.schemaJson(TargetTestResult);
const errorJson = HttpServerResponse.schemaJson(AutoReplyRequestError);

function empty(status: number) {
  return Effect.succeed(HttpServerResponse.empty({ status, ...jsonOptions }));
}

const withErrors = <A, E, R>(route: Effect.Effect<A, E, R>) =>
  route.pipe(
    Effect.catchCause((cause) => {
      const error = cause.reasons.find((reason) => reason._tag === "Fail");
      if (error === undefined) return empty(503);
      return Effect.catchTags(Effect.fail(error.error), {
        ReviewUnauthorized: () => empty(401),
        AuthOriginRefused: () => empty(403),
        PermissionDenied: () => empty(403),
        OrganizationNotFound: () => empty(404),
        TargetNotFound: () => empty(404),
        SchemaError: () => empty(400),
        HttpServerError: () => empty(400),
        TestRunning: () => empty(409),
        TestLimited: () =>
          Effect.succeed(
            HttpServerResponse.empty({
              status: 429,
              headers: { ...jsonOptions.headers, "retry-after": "60" },
            }),
          ),
        TestSendLimitUnavailable: () =>
          errorJson({ error: "test-limit-unavailable" }, { status: 503, ...jsonOptions }),
      }).pipe(Effect.catch(() => empty(503)));
    }),
  );

const get = Effect.gen(function* () {
  const { organizationId, publicId } = yield* HttpRouter.schemaPathParams(FormPath);
  const { userId } = yield* authorize(organizationId, "manage-destinations");
  const autoReplies = yield* AutoReplies;
  const settings = yield* autoReplies.get({ userId, organizationId, formPublicId: publicId });
  return yield* maybeSettingsJson(settings, jsonOptions);
});

const put = Effect.gen(function* () {
  const { organizationId, publicId } = yield* HttpRouter.schemaPathParams(FormPath);
  const { userId } = yield* authorize(organizationId, "manage-destinations");
  const input = yield* HttpServerRequest.schemaBodyJson(SaveAutoReply);
  const email = yield* EmailSender;
  const sender = yield* email.sender.pipe(
    Effect.asSome,
    Effect.catchTag("EmailProviderMissing", () => Effect.succeed(Option.none<EmailAddress>())),
  );
  const parsed = parseAutoReplySettings(input, sender);
  if (Result.isFailure(parsed)) {
    return yield* errorJson(parsed.failure, { status: 400, ...jsonOptions });
  }
  if (parsed.success.active && Option.isNone(sender)) {
    return yield* errorJson({ error: "email-provider-missing" }, { status: 503, ...jsonOptions });
  }
  const autoReplies = yield* AutoReplies;
  const saved = yield* autoReplies.save(
    { userId, organizationId, formPublicId: publicId },
    parsed.success,
  );
  return yield* settingsJson(saved, jsonOptions);
}).pipe(Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.kibibytes(16)));

const basePath = "/api/organizations/:organizationId/forms/:publicId/auto-reply";

export const autoReplyRoutes = Layer.unwrap(
  Effect.sync(() => {
    const guard = testConcurrencyGuard();

    const test = Effect.gen(function* () {
      const { organizationId, publicId } = yield* HttpRouter.schemaPathParams(FormPath);
      const { userId } = yield* authorize(organizationId, "test-destinations");
      const autoReplies = yield* AutoReplies;
      const testable = yield* autoReplies.testable({
        userId,
        organizationId,
        formPublicId: publicId,
      });
      const limit = yield* TestSendLimit;
      if (!(yield* limit.admit(testable.target.id))) return yield* TestLimited.make();
      const result = yield* guard.withLock(testable.target.id, () =>
        sendTestNotification({
          target: testable.target,
          form: testable.form,
          recipient: testable.adminEmail,
        }),
      );
      return yield* testJson(result, jsonOptions);
    });

    return Layer.mergeAll(
      HttpRouter.add("GET", basePath, withErrors(get)),
      HttpRouter.add("PUT", basePath, withErrors(put)),
      HttpRouter.add("POST", `${basePath}/test`, withErrors(test)),
    );
  }),
);
