import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { assert, beforeAll, it } from "@effect/vitest";
import { Effect, Layer, Schedule, Schema } from "effect";

import {
  call,
  createInbox,
  json,
  signIn,
} from "../../../tests/integration/organization-fixture.ts";
import { BulkReviewResult, InboxPage } from "../../domain/submissions/inbox.ts";
import { SubmissionId } from "../../domain/submissions/submission.id.ts";
import { outboxLive } from "../adapters/database/outbox.ts";
import { classificationQueueLive } from "../adapters/queues/classification-queue.ts";
import { publishPendingSubmissions } from "../jobs/submission-outbox.ts";

beforeAll(() => applyD1Migrations(env.DB, env.TEST_MIGRATIONS));

const readAccepted = Schema.decodeUnknownEffect(Schema.Struct({ "submission-id": SubmissionId }));
const readPage = Schema.decodeUnknownEffect(InboxPage);
const readBulkReview = Schema.decodeUnknownEffect(BulkReviewResult);
const outboxLayer = Layer.mergeAll(outboxLive, classificationQueueLive);

const sendQuarantined = Effect.fnUntraced(function* (publicId: string, label: string) {
  const accepted = yield* call("POST", `/f/${publicId}`, {
    email: "visitor@example.test",
    message: `Quarantined ${label}`,
    "fixture-verdict": "missing-solicitation",
  });
  assert.strictEqual(accepted.status, 202);
  const { "submission-id": submissionId } = yield* json(accepted).pipe(
    Effect.flatMap(readAccepted),
  );
  return submissionId;
});

it.live(
  "reviews quarantined submissions in batches and isolates other organizations",
  () =>
    Effect.gen(function* () {
      const headers = yield* signIn;
      const own = yield* createInbox("Batch primary", headers);
      const other = yield* createInbox("Batch secondary", headers);
      const ownForm = own.forms[0];
      const otherForm = other.forms[0];
      if (ownForm === undefined || otherForm === undefined) {
        return assert.fail("Expected forms for both organizations");
      }

      const first = yield* sendQuarantined(ownForm.publicId, "first");
      const second = yield* sendQuarantined(ownForm.publicId, "second");
      const third = yield* sendQuarantined(ownForm.publicId, "third");
      const foreign = yield* sendQuarantined(otherForm.publicId, "foreign");

      // Wait for classification to quarantine every submission before reviewing them.
      const outbox = yield* Layer.build(outboxLayer);
      yield* Effect.gen(function* () {
        yield* publishPendingSubmissions().pipe(Effect.provideContext(outbox));
        const rows = yield* Effect.promise(() =>
          env.DB.prepare(
            "SELECT submission_id FROM submission_inbox WHERE status = 'quarantined' AND submission_id IN (?, ?, ?, ?)",
          )
            .bind(first, second, third, foreign)
            .all(),
        );
        if (rows.results.length !== 4) return yield* Effect.fail("pending" as const);
      }).pipe(Effect.retry(Schedule.spaced("100 millis")), Effect.timeout("20 seconds"));

      const bulkPath = `/api/organizations/${own.id}/submission-reviews`;
      const missingId = SubmissionId.make("73123ee4-40bf-4c5f-b8ff-1d56cdaa7699");

      // Archive two submissions in one request while rejecting a foreign org's submission and an unknown ID.
      const archivedResponse = yield* call(
        "POST",
        bulkPath,
        { submissionIds: [first, second, foreign, missingId], decision: "dismiss" },
        headers,
      );
      assert.strictEqual(archivedResponse.status, 200);
      const archivedResult = yield* json(archivedResponse).pipe(Effect.flatMap(readBulkReview));
      assert.deepEqual(archivedResult, {
        applied: [first, second],
        failed: [foreign, missingId],
      });

      // The projection caught up before the response returned: Archived immediately lists both.
      const archivedList = yield* call(
        "GET",
        `/api/organizations/${own.id}/submissions?status=archived`,
        undefined,
        headers,
      ).pipe(Effect.flatMap(json), Effect.flatMap(readPage));
      assert.deepEqual(
        archivedList.entries.map(({ submissionId }) => submissionId).toSorted(),
        [first, second].toSorted(),
      );

      // Approve the remaining submission and verify an already-archived submission fails in the same batch.
      const approvedResponse = yield* call(
        "POST",
        bulkPath,
        { submissionIds: [third, first], decision: "approve" },
        headers,
      );
      assert.strictEqual(approvedResponse.status, 200);
      const approvedResult = yield* json(approvedResponse).pipe(Effect.flatMap(readBulkReview));
      assert.deepEqual(approvedResult, {
        applied: [third],
        failed: [first],
      });

      // The other organization's submission stayed quarantined even though the same account is admin there.
      const otherList = yield* call(
        "GET",
        `/api/organizations/${other.id}/submissions?status=quarantined`,
        undefined,
        headers,
      ).pipe(Effect.flatMap(json), Effect.flatMap(readPage));
      assert.deepEqual(
        otherList.entries.map(({ submissionId }) => submissionId),
        [foreign],
      );

      // Validation errors return 400.
      const emptyBatch = yield* call(
        "POST",
        bulkPath,
        { submissionIds: [], decision: "dismiss" },
        headers,
      );
      assert.strictEqual(emptyBatch.status, 400);
      const invalidDecision = yield* call(
        "POST",
        bulkPath,
        { submissionIds: [third], decision: "reclassify" },
        headers,
      );
      assert.strictEqual(invalidDecision.status, 400);
    }).pipe(Effect.scoped),
  30_000,
);
