import { InfiniteQueryObserver, QueryClient, type InfiniteData } from "@tanstack/react-query";
import { Schema } from "effect";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BulkDeletion, BulkReview } from "@rondyr/contracts/inbox";
import { OrganizationId, FormId, SubmissionId } from "@rondyr/contracts/submission.id";

import { messagesSearch } from "~/lib/messages-search";

import {
  applyDecision,
  deleteMessages,
  messageCountsQuery,
  messageListQuery,
  reviewMessages,
  type InboxEntry,
  type InboxPage,
  type OrganizationCounts,
  type SubmissionDetail,
} from "./messages.ts";

const decodeBulkReview = Schema.decodeUnknownSync(Schema.fromJsonString(BulkReview));
const decodeBulkDeletion = Schema.decodeUnknownSync(Schema.fromJsonString(BulkDeletion));

function urlOf(input: RequestInfo | URL): string {
  return input instanceof Request ? input.url : String(input);
}

const orgId = OrganizationId.make("org-cache-test");
const formId = FormId.make("form-cache-test");
const formPublicId = "contact";

function entryOf(id: string, status: InboxEntry["status"] = "quarantined"): InboxEntry {
  return {
    submissionId: SubmissionId.make(id),
    organizationId: orgId,
    formId,
    formPublicId,
    formName: "Contact",
    receivedAt: 1_700_000_000_000,
    status,
    reason: status === "quarantined" ? "probable-spam" : null,
    label: null,
    read: false,
    preview: { name: `Sender ${id}`, message: `Hello ${id}` },
  };
}

function detailOf(id: string, status: SubmissionDetail["status"]): SubmissionDetail {
  return {
    submissionId: SubmissionId.make(id),
    organizationId: orgId,
    formId,
    formPublicId,
    formName: "Contact",
    receivedAt: 1_700_000_000_000,
    status,
    reason: status === "quarantined" ? "probable-spam" : null,
    label: null,
    read: true,
    fields: { name: `Sender ${id}`, message: `Hello ${id}` },
    verification: {
      intake: null,
      intakeReason: null,
      priorSameSender: 0,
      priorSameContent: 0,
      intakeTraceId: null,
      outbox: null,
      events: [],
    },
  };
}

function countsOf(quarantined: number, archived: number, accepted = 0): OrganizationCounts {
  const counts = { received: 0, classifying: 0, accepted, quarantined, archived };
  return { ...counts, forms: [{ publicId: formPublicId, counts }] };
}

function pageData(
  entries: ReadonlyArray<InboxEntry>,
  cursor: string | null = null,
): InfiniteData<InboxPage, string | null> {
  return { pages: [{ entries, cursor }], pageParams: [null] };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const sub1 = "00000000-0000-4000-8000-000000000001";
const sub2 = "00000000-0000-4000-8000-000000000002";

describe("message cache updates after decisions and deletions", () => {
  it("drops a cached inactive destination folder so visiting Archived does not stay empty", () => {
    const client = new QueryClient();
    const quarantinedKey = messageListQuery(
      orgId,
      messagesSearch("quarantined", null, null),
    ).queryKey;
    const archivedKey = messageListQuery(orgId, messagesSearch("archived", null, null)).queryKey;
    const first = entryOf(sub1, "quarantined");

    client.setQueryData(quarantinedKey, pageData([first]));
    client.setQueryData(archivedKey, pageData([]));
    client.setQueryData(messageCountsQuery(orgId).queryKey, countsOf(1, 0));

    applyDecision(client, orgId, first, detailOf(sub1, "archived"));

    expect(client.getQueryData(quarantinedKey)).toEqual(pageData([]));
    expect(client.getQueryData(archivedKey)).toBeUndefined();
    expect(client.getQueryData(messageCountsQuery(orgId).queryKey)).toEqual(countsOf(0, 1));
  });

  it("resets an active list to load page 1 when all loaded entries leave and a cursor remains", async () => {
    const first = entryOf(sub1, "quarantined");
    const second = entryOf(sub2, "quarantined");
    const fetchMock = vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ entries: [second], cursor: null }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
    });
    const listOptions = messageListQuery(orgId, messagesSearch("quarantined", null, null));
    client.setQueryData(listOptions.queryKey, pageData([first], "next-cursor"));
    const observer = new InfiniteQueryObserver(client, listOptions);
    const unsubscribe = observer.subscribe(() => {});

    applyDecision(client, orgId, first, detailOf(sub1, "archived"));

    await vi.waitFor(() => {
      expect(client.getQueryData(listOptions.queryKey)).toEqual(pageData([second], null));
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("does not reload an active list when all entries leave and no next page exists", () => {
    const first = entryOf(sub1, "quarantined");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
    });
    const listOptions = messageListQuery(orgId, messagesSearch("quarantined", null, null));
    client.setQueryData(listOptions.queryKey, pageData([first], null));
    const observer = new InfiniteQueryObserver(client, listOptions);
    const unsubscribe = observer.subscribe(() => {});

    applyDecision(client, orgId, first, detailOf(sub1, "archived"));

    expect(client.getQueryData(listOptions.queryKey)).toEqual(pageData([], null));
    expect(fetchMock).not.toHaveBeenCalled();
    unsubscribe();
  });

  it("batches bulk reviews, clears stale Archived cache, and reloads an emptied paginated list", async () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      entryOf(`00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`, "quarantined"),
    );
    const nextEntry = entryOf("00000000-0000-4000-8000-000000000099", "quarantined");
    const reviewRequests: Array<{ readonly url: string; readonly count: number }> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = urlOf(input);
      if (url.endsWith("/submission-reviews")) {
        const body = decodeBulkReview(String(init?.body));
        reviewRequests.push({ url, count: body.submissionIds.length });
        return new Response(JSON.stringify({ applied: body.submissionIds, failed: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ entries: [nextEntry], cursor: null }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
    });
    const quarantinedOptions = messageListQuery(orgId, messagesSearch("quarantined", null, null));
    const archivedKey = messageListQuery(orgId, messagesSearch("archived", null, null)).queryKey;
    client.setQueryData(quarantinedOptions.queryKey, pageData(entries, "page-2"));
    client.setQueryData(archivedKey, pageData([]));
    client.setQueryData(messageCountsQuery(orgId).queryKey, countsOf(13, 0));

    const observer = new InfiniteQueryObserver(client, quarantinedOptions);
    const unsubscribe = observer.subscribe(() => {});

    const result = await reviewMessages(client, orgId, entries, "dismiss");

    expect(result).toEqual({
      done: 12,
      failed: 0,
      appliedIds: entries.map(({ submissionId }) => submissionId),
    });
    expect(reviewRequests).toEqual([
      { url: `/api/organizations/${orgId}/submission-reviews`, count: 10 },
      { url: `/api/organizations/${orgId}/submission-reviews`, count: 2 },
    ]);
    expect(client.getQueryData(archivedKey)).toBeUndefined();
    expect(client.getQueryData(messageCountsQuery(orgId).queryKey)).toEqual(countsOf(1, 12));
    await vi.waitFor(() => {
      expect(client.getQueryData(quarantinedOptions.queryKey)).toEqual(pageData([nextEntry], null));
    });
    unsubscribe();
  });

  it("batches bulk deletions into a single request and reloads an emptied paginated list", async () => {
    const entries = [
      entryOf("00000000-0000-4000-8000-000000000001", "archived"),
      entryOf("00000000-0000-4000-8000-000000000002", "archived"),
    ];
    const nextEntry = entryOf("00000000-0000-4000-8000-000000000003", "archived");
    const deleteRequests: Array<number> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = urlOf(input);
      if (url.endsWith("/submission-deletions")) {
        const body = decodeBulkDeletion(String(init?.body));
        deleteRequests.push(body.submissionIds.length);
        return new Response(JSON.stringify({ deleted: body.submissionIds }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ entries: [nextEntry], cursor: null }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
    });
    const archivedOptions = messageListQuery(orgId, messagesSearch("archived", null, null));
    client.setQueryData(archivedOptions.queryKey, pageData(entries, "page-2"));
    client.setQueryData(messageCountsQuery(orgId).queryKey, countsOf(0, 3));

    const observer = new InfiniteQueryObserver(client, archivedOptions);
    const unsubscribe = observer.subscribe(() => {});

    const result = await deleteMessages(client, orgId, entries);

    expect(result).toEqual({
      done: 2,
      failed: 0,
      appliedIds: entries.map(({ submissionId }) => submissionId),
    });
    expect(deleteRequests).toEqual([2]);
    expect(client.getQueryData(messageCountsQuery(orgId).queryKey)).toEqual(countsOf(0, 1));
    await vi.waitFor(() => {
      expect(client.getQueryData(archivedOptions.queryKey)).toEqual(pageData([nextEntry], null));
    });
    unsubscribe();
  });
});
