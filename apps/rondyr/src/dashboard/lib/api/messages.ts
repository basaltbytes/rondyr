import {
  infiniteQueryOptions,
  mutationOptions,
  queryOptions,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { Option, Schema } from "effect";

import {
  InboxCounts,
  InboxEntry,
  InboxPage,
  InboxRow,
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

/** What the cache knows of a message before a decision or a deletion. */
export type DecidedFrom = Pick<InboxRow, "submissionId" | "formPublicId" | "status">;

/**
 * Applies a decision to the cache, so it asks the API for nothing: the message takes its
 * new status in the lists that keep it and leaves the others, and the counts follow.
 */
export function applyDecision(
  client: QueryClient,
  organizationId: string,
  before: DecidedFrom,
  updated: SubmissionDetail,
) {
  client.setQueryData(messageQuery(organizationId, updated.submissionId).queryKey, updated);
  changeLists(client, organizationId, (entries, { folder }) =>
    folder === "all" || folder === updated.status
      ? entries.map((entry) =>
          entry.submissionId === updated.submissionId
            ? { ...entry, status: updated.status, reason: updated.reason, label: updated.label }
            : entry,
        )
      : entries.filter((entry) => entry.submissionId !== updated.submissionId),
  );
  client.setQueryData(messageCountsQuery(organizationId).queryKey, (counts) =>
    counts === undefined
      ? undefined
      : countsAfterMove(counts, before.formPublicId, before.status, updated.status),
  );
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

/** Takes a deleted message out of the cached lists and counts. */
function applyDeletion(client: QueryClient, organizationId: string, message: DecidedFrom) {
  changeLists(client, organizationId, (entries) =>
    entries.filter((entry) => entry.submissionId !== message.submissionId),
  );
  client.setQueryData(messageCountsQuery(organizationId).queryKey, (counts) =>
    counts === undefined
      ? undefined
      : countsAfterRemoval(counts, message.formPublicId, message.status),
  );
  client.removeQueries({
    queryKey: messageQuery(organizationId, message.submissionId).queryKey,
  });
}

/** Deletes a message, then takes it out of the cached lists and counts. */
export function deleteMessageMutation(organizationId: string) {
  return mutationOptions({
    mutationFn: (message: DecidedFrom) => deleteMessage(organizationId, message.submissionId),
    onSuccess: (_deleted, message, _context, { client }) =>
      applyDeletion(client, organizationId, message),
  });
}

/** How many messages of a selection an action changed, and how many it could not. */
export interface BulkResult {
  readonly done: number;
  readonly failed: number;
}

/** The requests of a selection that run at the same time. */
const bulkConcurrency = 4;

/**
 * Runs an action on each message of a selection, a few at a time. Each message is its
 * own request, so one that fails, such as a message another member decided first,
 * leaves the others done. After a failure the lists and the counts are read again.
 */
async function forEachMessage(
  client: QueryClient,
  organizationId: string,
  messages: ReadonlyArray<DecidedFrom>,
  run: (message: DecidedFrom) => Promise<void>,
): Promise<BulkResult> {
  let done = 0;
  for (let start = 0; start < messages.length; start += bulkConcurrency) {
    const results = await Promise.allSettled(
      messages.slice(start, start + bulkConcurrency).map(run),
    );
    done += results.filter(({ status }) => status === "fulfilled").length;
  }
  const failed = messages.length - done;
  if (failed > 0) await refreshMessages(client, organizationId).catch(() => undefined);
  return { done, failed };
}

/** Accepts or archives every message of a selection. */
export function reviewMessages(
  client: QueryClient,
  organizationId: string,
  messages: ReadonlyArray<DecidedFrom>,
  decision: "approve" | "dismiss",
) {
  return forEachMessage(client, organizationId, messages, async (message) => {
    const updated = await reviewMessage(organizationId, message.submissionId, decision);
    applyDecision(client, organizationId, message, updated);
  });
}

/** Deletes every message of a selection, for good. */
export function deleteMessages(
  client: QueryClient,
  organizationId: string,
  messages: ReadonlyArray<DecidedFrom>,
) {
  return forEachMessage(client, organizationId, messages, async (message) => {
    await deleteMessage(organizationId, message.submissionId);
    applyDeletion(client, organizationId, message);
  });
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
