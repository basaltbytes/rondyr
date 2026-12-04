import { Context, Effect } from "effect";

import {
  InboxFilter,
  InboxPage,
  InboxRow,
  OrganizationCounts,
  SubmissionDetail,
  SubmissionStatus,
} from "./inbox.ts";
import {
  InboxUnavailable,
  InvalidInboxCursor,
  SubmissionNotFound,
} from "./submission.rejection.ts";
import type { OrganizationId, SubmissionId } from "./submission.id.ts";
import type { SubmissionEventDetail } from "./verification.ts";

export interface ProjectedSubmissionEvent {
  readonly eventType: SubmissionEventDetail["_tag"];
  readonly occurredAt: number;
  readonly detail: SubmissionEventDetail;
}

export interface InboxChange {
  readonly submissionId: SubmissionId;
  readonly version: number;
  readonly status: typeof SubmissionStatus.Type;
  readonly reason: typeof InboxRow.Type.reason;
  readonly label: typeof InboxRow.Type.label;
  readonly event?: ProjectedSubmissionEvent;
}

export class InboxStore extends Context.Service<
  InboxStore,
  {
    readonly project: (change: InboxChange) => Effect.Effect<void, InboxUnavailable>;
    readonly list: (
      organizationId: OrganizationId,
      filter: typeof InboxFilter.Type,
      take: number,
      after: string | undefined,
    ) => Effect.Effect<typeof InboxPage.Type, InboxUnavailable | InvalidInboxCursor>;
    readonly counts: (
      organizationId: OrganizationId,
    ) => Effect.Effect<typeof OrganizationCounts.Type, InboxUnavailable>;
    readonly detail: (
      organizationId: OrganizationId,
      submissionId: SubmissionId,
    ) => Effect.Effect<typeof SubmissionDetail.Type, InboxUnavailable | SubmissionNotFound>;
    /**
     * Marks messages of the organization read at `at`, or unread again. A message that
     * is already read keeps the time it was first read.
     */
    readonly markRead: (
      organizationId: OrganizationId,
      submissionIds: ReadonlyArray<SubmissionId>,
      read: boolean,
      at: number,
    ) => Effect.Effect<void, InboxUnavailable>;
  }
>()("rondyr/domain/submissions/inbox-store/InboxStore") {}
