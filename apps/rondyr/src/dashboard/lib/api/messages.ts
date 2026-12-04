import {
  infiniteQueryOptions,
  mutationOptions,
  queryOptions,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { Option, Schema } from "effect";

import {
  BulkDeletionResult,
  BulkReviewResult,
  InboxCounts,
  InboxEntry,
  InboxPage,
  InboxRow,
  maxBulkDelete,
  maxBulkReview,
  maxReadStateChange,
  OrganizationCounts,
  SubmissionDetail,
  SubmissionStatus,
} from "@rondyr/contracts/inbox";
import { ScreeningPreview } from "@rondyr/contracts/verification";

import { countsAfterMove, countsAfterRemoval } from "~/lib/folder-counts";
import { MessagesSearch } from "~/lib/messages-search";

import { organizationPath, request, requestJson, statusOf } from "./request.ts";

/** A message in a page of the list. Its `preview` has every field, with long values cut short. */
export type InboxEntry = typeof InboxEntry.Type;
/** A message with its full fields, as the detail route and a decision return it. */
export type SubmissionDetail = typeof SubmissionDetail.Type;
/** What a message of the list and an open message share: everything but the fields. */
export type InboxRow = typeof InboxRow.Type;
export type SubmissionStatus = typeof SubmissionStatus.Type;
/** How many messages have each status. */
export type InboxCounts = typeof InboxCounts.Type;
/** The counts of an organization, and those of each of its forms that has a message. */
export type OrganizationCounts = typeof OrganizationCounts.Type;
export type InboxPage = typeof InboxPage.Type;

type Decision = "approve" | "dismiss" | "reclassify";

const decodeSearch = Schema.decodeUnknownOption(MessagesSearch);

/** The query of the API for a list: the status, the form and the search. */
function listParams({ folder, form, q }: MessagesSearch) {
  const params = new URLSearchParams();
  if (folder !== "all") params.set("status", folder);
  if (form !== undefined) params.set("form", form);
  if (q !== undefined) params.set("q", q);
  return params;
}

/** Every query of the messages of an organization: lists, messages and their deliveries. */
export function messagesKey(organizationId: string) {
  return [organizationId, "messages"] as const;
}

function listsKey(organizationId: string) {
  return [...messagesKey(organizationId), "list"] as const;
}

const firstPage: string | null = null;

/**
 * The messages of a folder, of one form or of all, with a text or not, a page at a time.
 * Each page gives the cursor of the next one.
 */
export function messageListQuery(organizationId: string, search: MessagesSearch) {
  // The router keeps every param of the address; the list depends on these three.
  const filter: MessagesSearch = { folder: search.folder, form: search.form, q: search.q };
  return infiniteQueryOptions({
    queryKey: [...listsKey(organizationId), filter] as const,
    queryFn: ({ pageParam, signal }) => {
      const params = listParams(search);
      if (pageParam !== null) params.set("after", pageParam);
      const path = `${organizationPath(organizationId, "submissions")}?${params}`;
      return requestJson(path, InboxPage, { signal });
    },
    initialPageParam: firstPage,
    getNextPageParam: (page) => page.cursor,
    placeholderData: (previousData, previousQuery) => {
      // Keep the previous list visible while refining or clearing a search in the same
      // organization, folder and form, so typing does not flash skeletons on every keystroke.
      if (previousData === undefined || previousQuery === undefined) return undefined;
      if (previousQuery.queryKey[0] !== organizationId || previousQuery.queryKey[2] !== "list") {
        return undefined;
      }
      const previous = decodeSearch(previousQuery.queryKey[3]);
      if (Option.isNone(previous)) return undefined;
      if (previous.value.folder !== filter.folder || previous.value.form !== filter.form) {
        return undefined;
      }
      return filter.q !== undefined || previous.value.q !== undefined ? previousData : undefined;
    },
  });
}

/** A message with its full fields. A list entry has long values cut short. */
export function messageQuery(organizationId: string, submissionId: string) {
  return queryOptions({
    queryKey: [...messagesKey(organizationId), submissionId] as const,
    queryFn: ({ signal }) =>
      requestJson(organizationPath(organizationId, "submissions", submissionId), SubmissionDetail, {
        signal,
      }),
  });
}

/**
 * How many messages of the organization and of each of its forms have each status. The
 * API reads every message of the organization to count them, so a decision and a deletion
 * move the counts in the cache, and only Refresh, a reload and a change of organization
 * read them again.
 */
export function messageCountsQuery(organizationId: string) {
  return queryOptions({
    queryKey: [organizationId, "message-counts"] as const,
    queryFn: ({ signal }) =>
      requestJson(organizationPath(organizationId, "submission-counts"), OrganizationCounts, {
        signal,
      }),
    staleTime: Number.POSITIVE_INFINITY,
    // The folders work without their counts, and a sidebar that opens tries again.
    retryOnMount: true,
  });
}

/** Reads the lists, the open message, its deliveries and the counts again. */
export async function refreshMessages(client: QueryClient, organizationId: string) {
  await Promise.all([
    client.invalidateQueries({ queryKey: messagesKey(organizationId) }),
    client.invalidateQueries({ queryKey: messageCountsQuery(organizationId).queryKey }),
  ]);
}

/**
 * The address of an export of a list, which the browser downloads with the session
 * cookie. The API sends at most the 10,000 newest messages.
 */
export function exportAddress(
  organizationId: string,
  format: "csv" | "jsonl",
  search: MessagesSearch,
) {
  const params = listParams(search);
  params.set("format", format);
  return `${organizationPath(organizationId, "submission-export")}?${params}`;
}

type Pages = InfiniteData<InboxPage, string | null>;

function isEmptiedWithMore(pages: Pages): boolean {
  const last = pages.pages.at(-1);
  if (last === undefined || last.cursor === null) return false;
  return pages.pages.every((page) => page.entries.length === 0);
}

/**
 * Drops an inactive list query so the next visit or hover-preload fetches fresh data without
 * flashing stale entries, or resets an active query so it immediately loads page 1 again.
 */
function reloadList(
  client: QueryClient,
  query: { readonly queryKey: ReadonlyArray<unknown>; getObserversCount: () => number },
) {
  if (query.getObserversCount() === 0) {
    client.removeQueries({ queryKey: query.queryKey, exact: true });
  } else {
    void client.resetQueries({ queryKey: query.queryKey, exact: true });
  }
}

/** Changes the entries of every cached list of the organization. */
function changeLists(
  client: QueryClient,
  organizationId: string,
  change: (entries: ReadonlyArray<InboxEntry>, search: MessagesSearch) => ReadonlyArray<InboxEntry>,
) {
  for (const query of client.getQueryCache().findAll({ queryKey: listsKey(organizationId) })) {
    const search = decodeSearch(query.queryKey[3]);
    if (Option.isNone(search)) continue;
    client.setQueryData<Pages>(query.queryKey, (pages) =>
      pages === undefined
        ? undefined
        : {
            ...pages,
            pages: pages.pages.map((page) => ({
              ...page,
              entries: change(page.entries, search.value),
            })),
          },
    );
  }
}

/**
 * Applies a status transition of one or more messages across every cached list of the
 * organization: destination folders drop their stale cache so opening them shows the newly
 * moved messages, `all` updates matching entries in place, and other folders drop the moved
 * entries and reload from page 1 if every loaded page became empty while more pages exist.
 */
function applyDecisionsToLists(
  client: QueryClient,
  organizationId: string,
  submissionIds: ReadonlySet<string>,
  status: SubmissionStatus,
  reason: InboxRow["reason"],
  label: InboxRow["label"],
  statusChanged: boolean,
) {
  for (const query of client.getQueryCache().findAll({ queryKey: listsKey(organizationId) })) {
    const search = decodeSearch(query.queryKey[3]);
    if (Option.isNone(search)) continue;
    const { folder } = search.value;
    if (folder === status && statusChanged) {
      reloadList(client, query);
      continue;
    }
    const pages = client.getQueryData<Pages>(query.queryKey);
    if (pages === undefined) continue;
    const next: Pages = {
      ...pages,
      pages: pages.pages.map((page) => ({
        ...page,
        entries:
          folder === "all" || folder === status
            ? page.entries.map((entry) =>
                submissionIds.has(entry.submissionId) ? { ...entry, status, reason, label } : entry,
              )
            : page.entries.filter((entry) => !submissionIds.has(entry.submissionId)),
      })),
    };
    if (folder !== "all" && folder !== status && isEmptiedWithMore(next)) {
      reloadList(client, query);
    } else {
      client.setQueryData<Pages>(query.queryKey, next);
    }
  }
}

/** What the cache knows of a message before a decision or a deletion. */
export type DecidedFrom = Pick<InboxRow, "submissionId" | "formPublicId" | "status">;

/**
 * Applies a decision to the cache: the message takes its new status in `all`, leaves the
 * other folders (reloading if the last loaded page emptied with more behind it), clears the
 * destination folder's cache so visiting it shows the moved message, and updates the counts.
 */
export function applyDecision(
  client: QueryClient,
  organizationId: string,
  before: DecidedFrom,
  updated: SubmissionDetail,
) {
  client.setQueryData(messageQuery(organizationId, updated.submissionId).queryKey, updated);
  applyDecisionsToLists(
    client,
    organizationId,
    new Set([updated.submissionId]),
    updated.status,
    updated.reason,
    updated.label,
    before.status !== updated.status,
  );
  client.setQueryData(messageCountsQuery(organizationId).queryKey, (counts) =>
    counts === undefined
      ? undefined
      : countsAfterMove(counts, before.formPublicId, before.status, updated.status),
  );
}

/** Applies a batch of manual approve/archive decisions to the cache in one pass. */
function applyBulkDecision(
  client: QueryClient,
  organizationId: string,
  applied: ReadonlyArray<DecidedFrom>,
  status: "accepted" | "archived",
) {
  const ids = new Set(applied.map(({ submissionId }) => submissionId));
  for (const message of applied) {
    const detailKey = messageQuery(organizationId, message.submissionId).queryKey;
    if (client.getQueryState(detailKey) === undefined) continue;
    client.setQueryData(detailKey, (current) =>
      current === undefined ? undefined : { ...current, status, reason: null, label: null },
    );
    void client.invalidateQueries({ queryKey: detailKey, exact: true });
  }
  applyDecisionsToLists(client, organizationId, ids, status, null, null, true);
  client.setQueryData(messageCountsQuery(organizationId).queryKey, (counts) => {
    if (counts === undefined) return undefined;
    let next = counts;
    for (const message of applied) {
      next = countsAfterMove(next, message.formPublicId, message.status, status);
    }
    return next;
  });
}

/**
 * Accept or archive a quarantined message, or send one that the classifier could not
 * analyze back to classification.
 */
export function reviewMessage(organizationId: string, submissionId: string, decision: Decision) {
  return requestJson(
    organizationPath(organizationId, "submissions", submissionId, decision),
    SubmissionDetail,
    { method: "POST" },
  );
}

export function reviewMessageMutation(organizationId: string) {
  return mutationOptions({
    mutationFn: ({ message, decision }: { message: DecidedFrom; decision: Decision }) =>
      reviewMessage(organizationId, message.submissionId, decision),
    onSuccess: (updated, { message }, _context, { client }) =>
      applyDecision(client, organizationId, message, updated),
  });
}

/**
 * Dry-run screening of an existing message against the form's and organization's
 * current saved rules. Leaves message status, history and deliveries unchanged.
 */
export function testScreening(organizationId: string, submissionId: string) {
  return requestJson(
    organizationPath(organizationId, "submissions", submissionId, "test-screening"),
    ScreeningPreview,
    { method: "POST" },
  );
}

export function testScreeningMutation(organizationId: string) {
  return mutationOptions({
    mutationFn: (submissionId: string) => testScreening(organizationId, submissionId),
  });
}

/**
 * Delete a message, its deliveries and their attempts, for good. A message that another
 * admin deleted first is gone either way.
 */
export async function deleteMessage(organizationId: string, submissionId: string) {
  try {
    await request(organizationPath(organizationId, "submissions", submissionId), {
      method: "DELETE",
    });
  } catch (cause) {
    if (statusOf(cause) !== 404) throw cause;
  }
}

/** Takes deleted messages out of the cached lists and counts, reloading any emptied list with more pages. */
function applyDeletions(
  client: QueryClient,
  organizationId: string,
  messages: ReadonlyArray<DecidedFrom>,
) {
  const ids = new Set(messages.map(({ submissionId }) => submissionId));
  for (const query of client.getQueryCache().findAll({ queryKey: listsKey(organizationId) })) {
    const search = decodeSearch(query.queryKey[3]);
    if (Option.isNone(search)) continue;
    const pages = client.getQueryData<Pages>(query.queryKey);
    if (pages === undefined) continue;
    const next: Pages = {
      ...pages,
      pages: pages.pages.map((page) => ({
        ...page,
        entries: page.entries.filter((entry) => !ids.has(entry.submissionId)),
      })),
    };
    if (isEmptiedWithMore(next)) {
      reloadList(client, query);
    } else {
      client.setQueryData<Pages>(query.queryKey, next);
    }
  }
  client.setQueryData(messageCountsQuery(organizationId).queryKey, (counts) => {
    if (counts === undefined) return undefined;
    let next = counts;
    for (const message of messages) {
      next = countsAfterRemoval(next, message.formPublicId, message.status);
    }
    return next;
  });
  for (const message of messages) {
    client.removeQueries({
      queryKey: messageQuery(organizationId, message.submissionId).queryKey,
    });
  }
}

/** Deletes a message, then takes it out of the cached lists and counts. */
export function deleteMessageMutation(organizationId: string) {
  return mutationOptions({
    mutationFn: (message: DecidedFrom) => deleteMessage(organizationId, message.submissionId),
    onSuccess: (_deleted, message, _context, { client }) =>
      applyDeletions(client, organizationId, [message]),
  });
}

/** How many messages of a selection an action changed, and how many it could not. */
export interface BulkResult {
  readonly done: number;
  readonly failed: number;
  readonly appliedIds: ReadonlyArray<string>;
}

/** Accepts or archives every message of a selection in batches. */
export async function reviewMessages(
  client: QueryClient,
  organizationId: string,
  messages: ReadonlyArray<DecidedFrom>,
  decision: "approve" | "dismiss",
): Promise<BulkResult> {
  const appliedIds = new Set<string>();
  for (let start = 0; start < messages.length; start += maxBulkReview) {
    const chunk = messages.slice(start, start + maxBulkReview);
    try {
      const result = await requestJson(
        organizationPath(organizationId, "submission-reviews"),
        BulkReviewResult,
        {
          method: "POST",
          json: {
            submissionIds: chunk.map(({ submissionId }) => submissionId),
            decision,
          },
        },
      );
      for (const id of result.applied) appliedIds.add(id);
    } catch (cause) {
      // Stop immediately when the session ended or rights were revoked; otherwise keep going.
      const status = statusOf(cause);
      if (status === 401 || status === 403) break;
    }
  }
  const applied = messages.filter(({ submissionId }) => appliedIds.has(submissionId));
  if (applied.length > 0) {
    applyBulkDecision(
      client,
      organizationId,
      applied,
      decision === "approve" ? "accepted" : "archived",
    );
  }
  const failed = messages.length - applied.length;
  if (failed > 0) await refreshMessages(client, organizationId).catch(() => undefined);
  return {
    done: applied.length,
    failed,
    appliedIds: applied.map(({ submissionId }) => submissionId),
  };
}

/** Deletes every message of a selection, for good, in batches. */
export async function deleteMessages(
  client: QueryClient,
  organizationId: string,
  messages: ReadonlyArray<DecidedFrom>,
): Promise<BulkResult> {
  const deleted: Array<DecidedFrom> = [];
  let countsDrifted = false;
  for (let start = 0; start < messages.length; start += maxBulkDelete) {
    const chunk = messages.slice(start, start + maxBulkDelete);
    try {
      const result = await requestJson(
        organizationPath(organizationId, "submission-deletions"),
        BulkDeletionResult,
        {
          method: "POST",
          json: { submissionIds: chunk.map(({ submissionId }) => submissionId) },
        },
      );
      deleted.push(...chunk);
      if (result.deleted.length < chunk.length) countsDrifted = true;
    } catch (cause) {
      // Stop immediately when the session ended or rights were revoked; otherwise keep going.
      const status = statusOf(cause);
      if (status === 401 || status === 403) break;
    }
  }
  if (deleted.length > 0) applyDeletions(client, organizationId, deleted);
  if (countsDrifted) {
    void client.invalidateQueries({ queryKey: messageCountsQuery(organizationId).queryKey });
  }
  const failed = messages.length - deleted.length;
  if (failed > 0) await refreshMessages(client, organizationId).catch(() => undefined);
  return {
    done: deleted.length,
    failed,
    appliedIds: deleted.map(({ submissionId }) => submissionId),
  };
}

/** Marks messages read or unread for the whole organization. */
export async function setReadState(
  organizationId: string,
  submissionIds: ReadonlyArray<string>,
  read: boolean,
) {
  for (let start = 0; start < submissionIds.length; start += maxReadStateChange) {
    await request(organizationPath(organizationId, "submission-read-state"), {
      method: "POST",
      json: { submissionIds: submissionIds.slice(start, start + maxReadStateChange), read },
    });
  }
}

/** Shows messages as read or unread in the cached lists and in the cached messages. */
function applyReadState(
  client: QueryClient,
  organizationId: string,
  submissionIds: ReadonlyArray<string>,
  read: boolean,
) {
  const changed = new Set(submissionIds);
  changeLists(client, organizationId, (entries) =>
    entries.map((entry) =>
      changed.has(entry.submissionId) && entry.read !== read ? { ...entry, read } : entry,
    ),
  );
  for (const submissionId of submissionIds) {
    client.setQueryData(messageQuery(organizationId, submissionId).queryKey, (message) =>
      message === undefined ? undefined : { ...message, read },
    );
  }
}

/**
 * Marks messages read or unread. The lists show it at once; if the API refuses, they
 * are read again.
 */
export function readStateMutation(organizationId: string) {
  return mutationOptions({
    mutationFn: ({
      submissionIds,
      read,
    }: {
      submissionIds: ReadonlyArray<string>;
      read: boolean;
    }) => setReadState(organizationId, submissionIds, read),
    onMutate: ({ submissionIds, read }, { client }) =>
      applyReadState(client, organizationId, submissionIds, read),
    onError: (_cause, _change, _result, { client }) =>
      client.invalidateQueries({ queryKey: messagesKey(organizationId) }),
  });
}

/** The message that the reader shows, so staying on it does not mark it read twice. */
let opened: string | null = null;

/**
 * A message opens in the reader: it is read from now on, for the whole organization.
 * A message that was marked unread while it is open stays unread until it opens again.
 */
export function messageOpened(client: QueryClient, organizationId: string, submissionId: string) {
  if (opened === submissionId) return;
  opened = submissionId;
  const known =
    client.getQueryData(messageQuery(organizationId, submissionId).queryKey)?.read ??
    client
      .getQueriesData<Pages>({ queryKey: listsKey(organizationId) })
      .flatMap(([, pages]) => pages?.pages ?? [])
      .flatMap(({ entries }) => entries)
      .find((entry) => entry.submissionId === submissionId)?.read;
  if (known === true) return;
  applyReadState(client, organizationId, [submissionId], true);
  void setReadState(organizationId, [submissionId], true)
    // The message itself may have arrived from the API, still unread, in the meantime.
    .then(() => applyReadState(client, organizationId, [submissionId], true))
    .catch(() => undefined);
}

/** The reader closed. */
export function messageClosed() {
  opened = null;
}
