import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { assert, beforeAll, it } from "@effect/vitest";
import { Effect, Schema } from "effect";

import { addMember } from "../../../tests/integration/member-fixture.ts";
import {
  call,
  createInbox,
  json,
  signIn,
} from "../../../tests/integration/organization-fixture.ts";
import { InboxPage, SubmissionDetail } from "../../domain/submissions/inbox.ts";
import { SubmissionId } from "../../domain/submissions/submission.id.ts";

beforeAll(() => applyD1Migrations(env.DB, env.TEST_MIGRATIONS));

const readAccepted = Schema.decodeUnknownEffect(Schema.Struct({ "submission-id": SubmissionId }));
const readPage = Schema.decodeUnknownEffect(InboxPage);
const readSubmission = Schema.decodeUnknownEffect(SubmissionDetail);

/** Sends a message to a form and gives its ID. */
const send = Effect.fnUntraced(function* (publicId: string, message: string) {
  const accepted = yield* call("POST", `/f/${publicId}`, {
    email: "customer@example.test",
    message,
  });
  assert.strictEqual(accepted.status, 202);
  const { "submission-id": submissionId } = yield* json(accepted).pipe(
    Effect.flatMap(readAccepted),
  );
  return submissionId;
});

const readAt = (submissionId: string) =>
  Effect.promise(() =>
    env.DB.prepare("SELECT read_at FROM submissions WHERE id = ?")
      .bind(submissionId)
      .first("read_at"),
  );

it.live("marks messages read and unread for the organization, and only for it", () =>
  Effect.gen(function* () {
    const owner = yield* signIn;
    const { id, forms } = yield* createInbox("Read state", owner);
    const form = forms[0];
    if (form === undefined) return assert.fail("Expected the contact form");
    const first = yield* send(form.publicId, "Is there room in the pottery class?");
    const second = yield* send(form.publicId, "Do you sell gift cards?");
    const listPath = `/api/organizations/${id}/submissions`;
    const statePath = `/api/organizations/${id}/submission-read-state`;
    const readOf = Effect.gen(function* () {
      const page = yield* call("GET", listPath, undefined, owner).pipe(
        Effect.flatMap(json),
        Effect.flatMap(readPage),
      );
      return Object.fromEntries(page.entries.map((entry) => [entry.submissionId, entry.read]));
    });

    // A message is unread until a member opens it.
    const atFirst = yield* readOf;
    assert.deepEqual(atFirst, { [first]: false, [second]: false });

    const marked = yield* call("POST", statePath, { submissionIds: [first], read: true }, owner);
    assert.strictEqual(marked.status, 204);
    const afterOne = yield* readOf;
    assert.deepEqual(afterOne, { [first]: true, [second]: false });
    const detail = yield* call("GET", `${listPath}/${first}`, undefined, owner).pipe(
      Effect.flatMap(json),
      Effect.flatMap(readSubmission),
    );
    assert.isTrue(detail.read);

    // The other members of the organization see the same state.
    const reviewer = yield* addMember(id, owner, "read-reviewer@example.test", "reviewer");
    const asReviewer = yield* call("GET", `${listPath}/${first}`, undefined, reviewer).pipe(
      Effect.flatMap(json),
      Effect.flatMap(readSubmission),
    );
    assert.isTrue(asReviewer.read);

    // A message that is read again keeps the time it was first read.
    const firstReadAt = yield* readAt(first);
    assert.isNumber(firstReadAt);
    const again = yield* call(
      "POST",
      statePath,
      { submissionIds: [first, second], read: true },
      reviewer,
    );
    assert.strictEqual(again.status, 204);
    const readAgainAt = yield* readAt(first);
    assert.strictEqual(readAgainAt, firstReadAt);
    const afterBoth = yield* readOf;
    assert.deepEqual(afterBoth, { [first]: true, [second]: true });

    const unread = yield* call("POST", statePath, { submissionIds: [first], read: false }, owner);
    assert.strictEqual(unread.status, 204);
    const unreadAt = yield* readAt(first);
    assert.strictEqual(unreadAt, null);
    const afterUnread = yield* readOf;
    assert.deepEqual(afterUnread, { [first]: false, [second]: true });

    // An admin of another organization reaches neither the route nor the messages.
    const other = yield* createInbox("Read state outsider", owner);
    const outsider = yield* addMember(other.id, owner, "read-outsider@example.test", "admin");
    const refused = yield* call(
      "POST",
      statePath,
      { submissionIds: [first], read: true },
      outsider,
    );
    assert.strictEqual(refused.status, 404);
    const elsewhere = yield* call(
      "POST",
      `/api/organizations/${other.id}/submission-read-state`,
      { submissionIds: [first], read: true },
      outsider,
    );
    assert.strictEqual(elsewhere.status, 204);
    const untouchedAt = yield* readAt(first);
    assert.strictEqual(untouchedAt, null);

    const empty = yield* call("POST", statePath, { submissionIds: [], read: true }, owner);
    assert.strictEqual(empty.status, 400);
    const anonymous = yield* call("POST", statePath, { submissionIds: [first], read: true });
    assert.strictEqual(anonymous.status, 401);
  }),
);
