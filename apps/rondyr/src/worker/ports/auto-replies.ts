import { Context, Effect, Schema } from "effect";

import type { AutoReplySettings } from "../../domain/deliveries/auto-reply.ts";
import type { DeliveryId, NotificationTarget } from "../../domain/deliveries/delivery.ts";
import type { EmailAddress } from "../../domain/deliveries/email.ts";
import type { OrganizationId } from "../../domain/submissions/submission.id.ts";
import type { FormScope, TargetNotFound } from "./notification-targets.ts";
import type { StorageUnavailable } from "./storage.ts";

/** Outcome of reserving one daily auto-reply slot for a delivery. */
export const AutoReplyReservation = Schema.Literals([
  "reserved",
  "recipient-limit",
  "organization-limit",
]);
export type AutoReplyReservation = typeof AutoReplyReservation.Type;

export interface TestableAutoReply {
  readonly target: typeof NotificationTarget.Type;
  readonly form: { readonly publicId: string; readonly name: string };
  readonly adminEmail: EmailAddress;
}

export interface AutoReplySendReservation {
  readonly deliveryId: DeliveryId;
  readonly organizationId: OrganizationId;
  /** Lowercase hex SHA-256 digest of the trimmed, lowercased respondent address. */
  readonly recipientHash: string;
  /** Milliseconds since the epoch. */
  readonly now: number;
}

export class AutoReplies extends Context.Service<
  AutoReplies,
  {
    /** The form's auto-reply configuration, or null if not yet configured. */
    readonly get: (
      form: FormScope,
    ) => Effect.Effect<AutoReplySettings | null, TargetNotFound | StorageUnavailable>;
    /**
     * Upsert the form's singleton `auto-reply` target row without deleting it
     * so past delivery rows stay intact.
     */
    readonly save: (
      form: FormScope,
      settings: AutoReplySettings,
    ) => Effect.Effect<AutoReplySettings, TargetNotFound | StorageUnavailable>;
    /** Load the stored auto-reply target and the signed-in admin's email from `auth_users`. */
    readonly testable: (
      form: FormScope,
    ) => Effect.Effect<TestableAutoReply, TargetNotFound | StorageUnavailable>;
    /**
     * Atomically reserve one auto-reply send for `deliveryId` under the per-recipient
     * and per-organization UTC daily caps. Idempotent on retries of the same `deliveryId`.
     */
    readonly reserveSend: (
      input: AutoReplySendReservation,
    ) => Effect.Effect<AutoReplyReservation, StorageUnavailable>;
  }
>()("rondyr/worker/ports/auto-replies/AutoReplies") {}
