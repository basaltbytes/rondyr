import { Clock, DateTime, Effect, Layer, Schema } from "effect";
import { SecureRandom } from "effect/crypto";

import {
  AutoReplySettings,
  maxRecipientAutoRepliesPerDay,
} from "../../../domain/deliveries/auto-reply.ts";
import { TargetId } from "../../../domain/deliveries/delivery.ts";
import { EmailAddress } from "../../../domain/deliveries/email.ts";
import { OrganizationId } from "../../../domain/submissions/submission.id.ts";
import {
  AutoReplies,
  type AutoReplyReservation,
  type AutoReplySendReservation,
} from "../../ports/auto-replies.ts";
import { TargetNotFound, type FormScope } from "../../ports/notification-targets.ts";
import { StorageUnavailable } from "../../ports/storage.ts";
import { AutoReplyConfiguration } from "../notifications/auto-reply-configuration.ts";
import { d1, database } from "./d1.ts";

const StoredAutoReplyConfiguration = Schema.fromJsonString(AutoReplyConfiguration);
const FormRow = Schema.Struct({ id: Schema.String });
const AutoReplyRow = Schema.Struct({
  id: TargetId,
  configuration: Schema.String,
  active: Schema.Literals([0, 1]),
  created_at: Schema.Int,
});
const TestableRow = Schema.Struct({
  id: TargetId,
  organization_id: OrganizationId,
  type: Schema.Literal("auto-reply"),
  configuration: Schema.fromJsonString(Schema.Json),
  public_id: Schema.String,
  name: Schema.String,
  admin_email: EmailAddress,
});
const ReservationStatusRow = Schema.Struct({
  reserved: Schema.Literals([0, 1]),
  recipient_count: Schema.Int,
  org_count: Schema.Int,
  org_limit: Schema.Int,
});

const decodeForms = Schema.decodeUnknownEffect(Schema.Array(FormRow));
const decodeRows = Schema.decodeUnknownEffect(Schema.Array(AutoReplyRow));
const decodeConfiguration = Schema.decodeUnknownEffect(StoredAutoReplyConfiguration);
const encodeConfiguration = Schema.encodeEffect(StoredAutoReplyConfiguration);
const decodeTestable = Schema.decodeUnknownEffect(Schema.Array(TestableRow));
const decodeReservationStatus = Schema.decodeUnknownEffect(ReservationStatusRow);

const unreadable = () => StorageUnavailable.make();

const toSettings = Effect.fnUntraced(function* (row: typeof AutoReplyRow.Type) {
  const configuration = yield* decodeConfiguration(row.configuration).pipe(
    Effect.mapError(unreadable),
  );
  return AutoReplySettings.make({
    active: row.active === 1,
    emailField: configuration.emailField,
    replyTo: configuration.replyTo ?? null,
    language: configuration.language,
    subjectTemplate: configuration.subjectTemplate,
    bodyTemplate: configuration.bodyTemplate,
  });
});

const get = Effect.fn("AutoReplies.get")(function* (form: FormScope) {
  const db = yield* database;
  const [forms, targets] = yield* d1(() =>
    db.batch([
      db
        .prepare(`
      SELECT f.id FROM forms f JOIN organization_members m ON m.organization_id = f.organization_id
      WHERE m.user_id = ?1 AND f.organization_id = ?2 AND f.public_id = ?3 AND m.role = 'admin'
    `)
        .bind(form.userId, form.organizationId, form.formPublicId),
      db
        .prepare(`
      SELECT t.id, t.configuration, t.active, t.created_at
      FROM notification_targets t
        JOIN forms f ON f.id = t.form_id AND f.organization_id = t.organization_id
        JOIN organization_members m ON m.organization_id = t.organization_id
      WHERE m.user_id = ?1 AND t.organization_id = ?2 AND f.public_id = ?3
        AND m.role = 'admin' AND t.type = 'auto-reply'
    `)
        .bind(form.userId, form.organizationId, form.formPublicId),
    ]),
  );
  const found = yield* decodeForms(forms?.results ?? []).pipe(Effect.mapError(unreadable));
  if (found.length === 0) return yield* TargetNotFound.make();
  const [row] = yield* decodeRows(targets?.results ?? []).pipe(Effect.mapError(unreadable));
  if (row === undefined) return null;
  return yield* toSettings(row);
});

const save = Effect.fn("AutoReplies.save")(function* (
  form: FormScope,
  settings: AutoReplySettings,
) {
  const db = yield* database;
  const id = TargetId.make(SecureRandom.uuidV4Unsafe());
  const configuration = yield* encodeConfiguration({
    emailField: settings.emailField,
    ...(settings.replyTo !== null && { replyTo: settings.replyTo }),
    language: settings.language,
    subjectTemplate: settings.subjectTemplate,
    bodyTemplate: settings.bodyTemplate,
  }).pipe(Effect.orDie);
  const now = yield* Clock.currentTimeMillis;
  // Never delete the singleton row: deliveries.target_id cascades on delete.
  // Turning auto-replies off updates active = 0 while preserving past deliveries.
  const upserted = yield* d1(() =>
    db
      .prepare(`
    INSERT INTO notification_targets (id, organization_id, form_id, type, configuration, active, created_at)
    SELECT ?1, f.organization_id, f.id, 'auto-reply', ?2, ?3, ?4
    FROM forms f JOIN organization_members m ON m.organization_id = f.organization_id
    WHERE m.user_id = ?5 AND f.organization_id = ?6 AND f.public_id = ?7 AND m.role = 'admin'
    ON CONFLICT (form_id) WHERE type = 'auto-reply'
    DO UPDATE SET configuration = excluded.configuration, active = excluded.active
    RETURNING id, configuration, active, created_at
  `)
      .bind(
        id,
        configuration,
        settings.active ? 1 : 0,
        now,
        form.userId,
        form.organizationId,
        form.formPublicId,
      )
      .all(),
  );
  const [row] = yield* decodeRows(upserted.results).pipe(Effect.mapError(unreadable));
  if (row === undefined) return yield* TargetNotFound.make();
  return yield* toSettings(row);
});

const testable = Effect.fn("AutoReplies.testable")(function* (form: FormScope) {
  const db = yield* database;
  const found = yield* d1(() =>
    db
      .prepare(`
    SELECT t.id, t.organization_id, t.type, t.configuration, f.public_id, f.name, u.email AS admin_email
    FROM notification_targets t
      JOIN forms f ON f.id = t.form_id AND f.organization_id = t.organization_id
      JOIN organization_members m ON m.organization_id = t.organization_id
      JOIN auth_users u ON u.id = m.user_id
    WHERE m.user_id = ?1 AND t.organization_id = ?2 AND f.public_id = ?3
      AND m.role = 'admin' AND t.type = 'auto-reply'
  `)
      .bind(form.userId, form.organizationId, form.formPublicId)
      .all(),
  );
  const [row] = yield* decodeTestable(found.results).pipe(Effect.mapError(unreadable));
  if (row === undefined) return yield* TargetNotFound.make();
  return {
    target: {
      id: row.id,
      organizationId: row.organization_id,
      type: row.type,
      configuration: row.configuration,
    },
    form: { publicId: row.public_id, name: row.name },
    adminEmail: row.admin_email,
  };
});

const reserveSend = Effect.fn("AutoReplies.reserveSend")(function* (
  input: AutoReplySendReservation,
) {
  const db = yield* database;
  const day = DateTime.formatIsoDateUtc(DateTime.makeUnsafe(input.now));
  // One D1 transaction: insert only when delivery_id is not already reserved and
  // both daily caps have room; retries of the same delivery_id see reserved = 1.
  const [, statusResult] = yield* d1(() =>
    db.batch([
      db
        .prepare(`
      INSERT INTO auto_reply_sends (delivery_id, organization_id, recipient_hash, day, created_at)
      SELECT ?1, o.id, ?3, ?4, ?5
      FROM organizations o
      WHERE o.id = ?2
        AND NOT EXISTS (SELECT 1 FROM auto_reply_sends WHERE delivery_id = ?1)
        AND (
          SELECT COUNT(*) FROM auto_reply_sends
          WHERE recipient_hash = ?3 AND day = ?4
        ) < ?6
        AND (
          SELECT COUNT(*) FROM auto_reply_sends
          WHERE organization_id = ?2 AND day = ?4
        ) < o.daily_auto_reply_limit
      ON CONFLICT (delivery_id) DO NOTHING
    `)
        .bind(
          input.deliveryId,
          input.organizationId,
          input.recipientHash,
          day,
          input.now,
          maxRecipientAutoRepliesPerDay,
        ),
      db
        .prepare(`
      SELECT
        EXISTS (SELECT 1 FROM auto_reply_sends WHERE delivery_id = ?1) AS reserved,
        (SELECT COUNT(*) FROM auto_reply_sends WHERE recipient_hash = ?3 AND day = ?4) AS recipient_count,
        (SELECT COUNT(*) FROM auto_reply_sends WHERE organization_id = ?2 AND day = ?4) AS org_count,
        COALESCE((SELECT daily_auto_reply_limit FROM organizations WHERE id = ?2), 0) AS org_limit
    `)
        .bind(input.deliveryId, input.organizationId, input.recipientHash, day),
    ]),
  );
  const status = yield* decodeReservationStatus(statusResult?.results[0]).pipe(
    Effect.mapError(unreadable),
  );
  const outcome: AutoReplyReservation =
    status.reserved === 1
      ? "reserved"
      : status.recipient_count >= maxRecipientAutoRepliesPerDay
        ? "recipient-limit"
        : "organization-limit";
  return outcome;
});

export const autoRepliesLive = Layer.succeed(AutoReplies, {
  get,
  save,
  testable,
  reserveSend,
});
