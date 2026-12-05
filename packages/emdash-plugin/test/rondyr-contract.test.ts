// `cloudflare:workers` is typed by the app's generated apps/rondyr/worker-configuration.d.ts,
// which pulls in the Worker's sources; `cloudflare:test` gives the same bindings.
import { applyD1Migrations, env } from "cloudflare:test";
import { z } from "astro/zod";
import { beforeAll, expect, it, vi } from "vitest";

import { supportedLanguages as rondyrLanguages } from "../../../apps/rondyr/src/domain/languages.ts";
import { testOrigin, testSetupToken } from "../../../apps/rondyr/tests/integration/auth-fixture.ts";
import { registerVirtualPasskey } from "../../../apps/rondyr/tests/integration/webauthn-helper.mjs";
import { DeclaredForm } from "../src/core/declared-forms.ts";
import { flattenFields, type FormLayout } from "../src/core/fields.ts";
import { newEntry, QueueEntry } from "../src/core/queue.ts";
import { RondyrClient } from "../src/core/rondyr-client.ts";
import { verifyWebhook } from "../src/core/signature.ts";
import { prepareDeclaredSubmission } from "../src/declared-submission.ts";
import { enqueue } from "../src/enqueue.ts";
import { attempt, sendDue } from "../src/delivery.ts";
import { Store } from "../src/store.ts";
import { supportedLanguages as pluginLanguages } from "../src/strings.ts";
import { memoryHost } from "../src/testing/memory-storage.ts";
import { receiveWebhook } from "../src/webhook.ts";

// The plugin's own code against the built Rondyr Worker, in workerd: intake with a
// token and an idempotency key, the folders and counts, a decision, then the
// webhook that Rondyr signs, checked by the plugin's verification.

beforeAll(() => applyD1Migrations(env.DB, env.TEST_MIGRATIONS));

const worker = (url: string, init?: RequestInit) => env.TEST_WORKER.fetch(url, init);

async function api(method: string, path: string, body: string | null, headers: HeadersInit) {
  const request = new Headers(headers);
  request.set("origin", testOrigin);
  if (body !== null) request.set("content-type", "application/json");
  return worker(new URL(path, testOrigin).href, { method, headers: request, body });
}

const Session = z.object({
  id: z.string(),
  name: z.string(),
  forms: z.array(z.object({ publicId: z.string() })),
});
const Created = z.object({ token: z.string() });
const Issued = z.object({ secret: z.string() });
const Received = z.array(
  z.object({ headers: z.record(z.string(), z.string()), body: z.string(), path: z.string() }),
);
const Delivered = z.object({
  type: z.literal("submission.accepted"),
  submission: z.object({ id: z.string(), fields: z.record(z.string(), z.string()) }),
  form: z.object({ id: z.string() }),
});

const owner = {
  name: "Contract owner",
  email: "contract@example.test",
};
let ownerSession: Promise<string> | undefined;

const CreationOptions = z.object({
  challenge: z.string(),
  rp: z.object({ id: z.string() }),
  user: z.object({ id: z.string() }),
});

async function signIn() {
  const optionsResponse = await api("POST", "/api/setup/options", JSON.stringify(owner), {
    authorization: `Bearer ${testSetupToken}`,
  });
  expect(optionsResponse.status).toBe(200);
  const creationOptions = CreationOptions.parse(await optionsResponse.json());
  const { credential } = await registerVirtualPasskey(creationOptions, testOrigin);
  const setup = await api("POST", "/api/setup/verify", JSON.stringify({ credential }), {
    authorization: `Bearer ${testSetupToken}`,
  });
  expect(setup.status).toBe(201);
  return setup.headers
    .getSetCookie()
    .map((value: string) => value.split(";", 1)[0])
    .join("; ");
}

async function siteOrganization(organizationName = "EmDash site") {
  // Each test gets a fresh organization. Reuse the owner's session so setup
  // does not depend on the email sign-in rate limit.
  ownerSession ??= signIn();
  const cookie = await ownerSession;
  const inbox = JSON.stringify({
    organizationName,
    formName: "Contact",
    businessContext: "",
  });
  expect((await api("POST", "/api/organizations", inbox, { cookie })).status).toBe(201);
  const listed = await api("GET", "/api/organizations", null, { cookie });
  const organization = z
    .array(Session)
    .parse(await listed.json())
    .find(({ name }) => name === organizationName);
  const form = organization?.forms[0];
  if (organization === undefined || form === undefined) throw new Error("Expected a form");
  const tokens = `/api/organizations/${organization.id}/api-tokens`;
  const created = await api("POST", tokens, JSON.stringify({ name: "EmDash site" }), { cookie });
  const { token } = Created.parse(await created.json());
  return { cookie, organizationId: organization.id, publicId: form.publicId, token };
}

const layout: FormLayout = {
  slug: "contact",
  name: "Contact",
  fields: [
    { name: "name", label: "Name", type: "text" },
    { name: "email", label: "Email", type: "email" },
    { name: "topics", label: "Topics", type: "checkbox-group" },
    { name: "message", label: "Message", type: "textarea" },
    { name: "cv", label: "CV", type: "file" },
  ],
};

it("sends, reads, decides and verifies the webhook with the plugin's code", async () => {
  const { cookie, organizationId, publicId, token } = await siteOrganization();
  const prefix = `/emdash-contract-${crypto.randomUUID()}`;
  const target = await api(
    "POST",
    `/api/organizations/${organizationId}/forms/${publicId}/targets`,
    JSON.stringify({ type: "webhook", url: `https://site.example.com${prefix}/ok` }),
    { cookie },
  );
  expect(target.status).toBe(201);
  const { secret } = Issued.parse(await target.json());
  const honeypot = await api(
    "PUT",
    `/api/organizations/${organizationId}/forms/${publicId}/honeypot`,
    JSON.stringify({ field: "_hp" }),
    { cookie },
  );
  expect(honeypot.status).toBe(200);

  const client = new RondyrClient(worker, testOrigin, token);
  const fields = {
    ...flattenFields(layout, {
      name: "Ada",
      email: "ada@example.com",
      topics: ["Pottery", "Glazing"],
      message: "Is there room in the class?",
      cv: "cv.pdf",
    }),
    // The form's honeypot field, filled: Rondyr quarantines the message at intake.
    _hp: "filled",
  };
  const key = crypto.randomUUID();
  const intake = await client.submit(publicId, fields, key);
  expect(intake).toEqual({ status: 202, submissionId: expect.any(String) });
  // The retry after a timeout: same key, nothing new stored, the same submission ID.
  expect(await client.submit(publicId, fields, key)).toEqual(intake);
  const stored = await env.DB.prepare(
    "SELECT COUNT(*) AS count FROM submissions s JOIN forms f ON f.id = s.form_id WHERE f.public_id = ?",
  )
    .bind(publicId)
    .first("count");
  expect(stored).toBe(1);

  const organization = await client.organization();
  expect(organization.id).toBe(organizationId);
  const page = await vi.waitFor(
    async () => {
      const next = await client.list(organizationId, "quarantined", publicId, null);
      expect(next.entries).toHaveLength(1);
      return next;
    },
    { timeout: 15_000, interval: 100 },
  );
  const [entry] = page.entries;
  if (entry === undefined) throw new Error("Expected an entry");
  expect(entry.reason).toBe("honeypot");
  // The ID of the `202` is the submission's ID, which the webhook payload carries.
  expect(intake).toEqual({ status: 202, submissionId: entry.submissionId });
  const counts = await client.counts(organizationId);
  expect(counts.quarantined).toBe(1);
  expect(counts.forms).toEqual([{ publicId, counts: expect.objectContaining({ quarantined: 1 }) }]);
  const detail = await client.detail(organizationId, entry.submissionId);
  expect(detail.fields).toEqual(fields);

  const accepted = await client.decide(organizationId, entry.submissionId, "approve");
  expect(accepted.status).toBe("accepted");
  await expect(client.decide(organizationId, entry.submissionId, "dismiss")).rejects.toMatchObject({
    failure: "conflict",
  });
  expect((await client.list(organizationId, "accepted", null, null)).entries).toHaveLength(1);

  const request = await vi.waitFor(
    async () => {
      const response = await env.WEBHOOK_RECEIVER.fetch(
        `https://receiver.test/__received?prefix=${encodeURIComponent(`${prefix}/`)}`,
      );
      const [first, ...others] = Received.parse(await response.json());
      expect(others).toEqual([]);
      if (first === undefined) throw new Error("The webhook has not arrived yet");
      return first;
    },
    { timeout: 30_000, interval: 200 },
  );
  const body = new TextEncoder().encode(request.body);
  const headers = new Headers(request.headers);
  expect(await verifyWebhook(body, headers, secret, Date.now())).toBe("valid");
  expect(await verifyWebhook(body, headers, "whsec_another-secret", Date.now())).toBe(
    "invalid-signature",
  );
  expect(await verifyWebhook(body, headers, secret, Date.now() + 301_000)).toBe("stale-timestamp");
  const tampered = new TextEncoder().encode(request.body.replace("Ada", "Eve"));
  expect(await verifyWebhook(tampered, headers, secret, Date.now())).toBe("invalid-signature");
  expect(Delivered.parse(JSON.parse(request.body))).toEqual({
    type: "submission.accepted",
    submission: { id: entry.submissionId, fields },
    form: { id: publicId },
  });

  // The plugin's webhook route on the request Rondyr sent: one email per recipient of the
  // EmDash form the message came from, once. A second EmDash form shares the Rondyr form.
  const { host, lines } = memoryHost();
  const store = new Store(host);
  await store.putLink("contact", { rondyrFormId: publicId, recipients: ["team@example.com"] });
  await store.putLink("contact-fr", { rondyrFormId: publicId, recipients: ["equipe@example.com"] });
  await store.putLayout(layout);
  // What the queue records from the `202` above.
  await store.putOrigin(entry.submissionId, { formSlug: "contact", recordedAt: Date.now() });
  const sent: { to: string; subject: string; text: string; replyTo?: string }[] = [];
  const email = { send: async (message: (typeof sent)[number]) => void sent.push(message) };
  const site = { ...host, email, input: body, request: { headers } };
  expect(await receiveWebhook(site, [secret], Date.now())).toEqual({ status: 200, emailed: 1 });
  expect(await receiveWebhook(site, [secret], Date.now())).toEqual({ status: 200, emailed: 0 });
  expect(sent).toEqual([
    {
      to: "team@example.com",
      subject: "New submission: Contact",
      replyTo: "ada@example.com",
      text: expect.stringContaining(
        "Topics: Pottery, Glazing\nMessage: Is there room in the class?",
      ),
    },
  ]);
  expect(lines).toEqual([]);
});

it("stores a submission once when the first attempt times out after Rondyr stored it", async () => {
  const { organizationId, publicId, token } = await siteOrganization("Timeout site");
  const { host } = memoryHost();
  const store = new Store(host);
  await store.putLink("contact", { rondyrFormId: publicId, recipients: [] });
  const id = crypto.randomUUID();
  await store.createQueueEntry(id, newEntry("contact", { message: "Sent during a timeout" }, 0));
  let calls = 0;
  const http = {
    fetch: async (url: string, init?: RequestInit) => {
      calls += 1;
      const response = await worker(url, init);
      // The first answer never reaches the site, as after a timeout.
      if (calls === 1) throw new Error("The request timed out");
      return response;
    },
  };
  const options = { url: testOrigin };
  expect(await attempt({ ...host, http }, options, token, id, () => 0)).toBe("retry");
  const retry = await store.queueEntry(id);
  expect(retry).toMatchObject({ state: "pending", attempts: 1, lastStatus: null });
  expect(await attempt({ ...host, http }, options, token, id, () => 60_000)).toBe("sent");
  expect(await store.queueEntry(id)).toBeNull();
  const client = new RondyrClient(worker, testOrigin, token);
  const counts = await client.counts(organizationId);
  const total =
    counts.received + counts.classifying + counts.accepted + counts.quarantined + counts.archived;
  expect(total).toBe(1);
});

it("loses and duplicates nothing when Rondyr is unreachable for an hour", async () => {
  const { organizationId, publicId, token } = await siteOrganization("Outage site");
  const { host, collections } = memoryHost();
  const store = new Store(host);
  await store.putLink("contact", { rondyrFormId: publicId, recipients: [] });
  const start = Date.UTC(2026, 10, 21, 9);
  const clock = { now: start };
  const ids = Array.from({ length: 3 }, () => crypto.randomUUID());
  for (const [index, id] of ids.entries()) {
    const fields = { email: `visitor-${index}@example.com`, message: `Message ${index}` };
    await store.createQueueEntry(id, newEntry("contact", fields, start));
  }
  const outageEnds = start + 3_600_000;
  const keys: string[] = [];
  let lostAnswer = false;
  const http = {
    fetch: async (url: string, init?: RequestInit) => {
      keys.push(new Headers(init?.headers).get("idempotency-key") ?? "");
      if (clock.now < outageEnds) throw new TypeError("Network connection lost");
      const response = await worker(url, init);
      // The first answer after the outage is lost after Rondyr stored the message.
      if (!lostAnswer) {
        lostAnswer = true;
        throw new DOMException("The operation timed out", "TimeoutError");
      }
      return response;
    },
  };
  const options = { url: testOrigin };
  // The attempts right after each visitor's response, during the outage.
  for (const id of ids) await attempt({ ...host, http }, options, token, id, () => clock.now);
  // Then the cron, once a minute, until the queue is empty.
  for (let run = 0; run < 1_000 && collections.queue.rows.size > 0; run += 1) {
    const due = [...collections.queue.rows.values()].map(
      ({ data }) => QueueEntry.parse(data).nextAttemptAt,
    );
    const next = Math.max(clock.now + 60_000, Math.min(...due));
    clock.now = Math.ceil(next / 60_000) * 60_000;
    await sendDue({ ...host, http }, options, token, () => clock.now);
  }
  expect(collections.queue.rows.size).toBe(0);
  expect(clock.now).toBeGreaterThan(outageEnds);
  // Every attempt for a message used its own key, and one key was sent again after the lost answer.
  expect(new Set(keys)).toEqual(new Set(ids));
  const client = new RondyrClient(worker, testOrigin, token);
  const counts = await client.counts(organizationId);
  const total =
    counts.received + counts.classifying + counts.accepted + counts.quarantined + counts.archived;
  expect(total).toBe(3);
});

it("sends a declared form's widget token to the built Worker and strips it from storage", async () => {
  const { cookie, organizationId, publicId, token } = await siteOrganization("Declared forms site");
  const siteKey = "contract_site_key";
  const secretKey = "contract-declared-turnstile";
  const configured = await api(
    "PUT",
    `/api/organizations/${organizationId}/forms/${publicId}/turnstile`,
    JSON.stringify({ siteKey, secretKey }),
    { cookie },
  );
  expect(configured.status).toBe(200);
  const client = new RondyrClient(worker, testOrigin, token);
  expect((await client.organization()).forms).toContainEqual(
    expect.objectContaining({ publicId, turnstileSiteKey: siteKey }),
  );
  const form = DeclaredForm.parse({
    slug: "contact",
    name: "Contact",
    spamProtection: "turnstile",
    fields: [{ name: "message", type: "textarea", required: true, labels: { en: "Message" } }],
  });
  const visitorToken = `valid-${secretKey}`;
  const visitorIp = "192.0.2.20";
  const submission = prepareDeclaredSubmission(
    form,
    {
      formId: "contact",
      locale: "en",
      fileFields: [],
      data: {
        message: "Is there room in the pottery class?",
        "cf-turnstile-response": visitorToken,
      },
    },
    visitorIp,
  );
  if (submission.entry === undefined) throw new Error("Expected a valid submission");
  const { host } = memoryHost();
  const store = new Store(host);
  await store.putLink(form.slug, { rondyrFormId: publicId, recipients: [] });
  await enqueue(host, submission.entry, 0);

  const result = await attempt(
    { ...host, http: { fetch: worker } },
    { url: testOrigin },
    token,
    submission.entry.submissionId,
    () => 0,
  );

  expect(result).toBe("sent");
  expect(await store.queueEntry(submission.entry.submissionId)).toBeNull();
  const row = await env.DB.prepare(
    "SELECT s.fields, s.intake_reason FROM submissions s JOIN forms f ON f.id = s.form_id WHERE f.public_id = ?",
  )
    .bind(publicId)
    .first();
  expect(row).toEqual({
    fields: JSON.stringify({ message: "Is there room in the pottery class?" }),
    intake_reason: null,
  });
  const checks = await env.SITEVERIFY_FIXTURE.fetch(
    `https://siteverify.test/__calls?secret=${secretKey}`,
  );
  expect(await checks.json()).toEqual([
    { secret: secretKey, token: "XXXX.DUMMY.TOKEN.XXXX" },
    { secret: secretKey, token: visitorToken, remoteip: visitorIp },
  ]);
});

it("signals autoReplyScheduled on the webhook so EmDash skips its own auto-reply while still notifying admins", async () => {
  const { cookie, organizationId, publicId, token } = await siteOrganization(
    "EmDash auto-reply coexistence",
  );
  const prefix = `/emdash-coexist-${crypto.randomUUID()}`;
  const target = await api(
    "POST",
    `/api/organizations/${organizationId}/forms/${publicId}/targets`,
    JSON.stringify({ type: "webhook", url: `https://site.example.com${prefix}/ok` }),
    { cookie },
  );
  expect(target.status).toBe(201);
  const { secret } = Issued.parse(await target.json());

  const autoReplyResponse = await api(
    "PUT",
    `/api/organizations/${organizationId}/forms/${publicId}/auto-reply`,
    JSON.stringify({
      active: true,
      emailField: "email",
      replyTo: null,
      language: "en",
      subjectTemplate: "Got your message ({{form.name}})",
      bodyTemplate: "We received your submission {{submission.id}}.",
    }),
    { cookie },
  );
  expect(autoReplyResponse.status).toBe(200);

  const client = new RondyrClient(worker, testOrigin, token);
  const visitorEmail = `coexist-${crypto.randomUUID().slice(0, 8)}@example.test`;
  const intake = await client.submit(
    publicId,
    {
      name: "Ada",
      email: visitorEmail,
      message: "Is there room in the pottery class?",
      "fixture-verdict": "accept",
    },
    crypto.randomUUID(),
  );
  expect(intake).toEqual({ status: 202, submissionId: expect.any(String) });
  if (intake.status !== 202 || intake.submissionId === null) {
    throw new Error("Expected 202 intake with submissionId");
  }

  const webhook = await vi.waitFor(
    async () => {
      const response = await env.WEBHOOK_RECEIVER.fetch(
        `https://receiver.test/__received?prefix=${encodeURIComponent(`${prefix}/`)}`,
      );
      const [first] = Received.parse(await response.json());
      if (first === undefined) throw new Error("Webhook has not arrived yet");
      return first;
    },
    { timeout: 30_000, interval: 200 },
  );

  const parsedPayload = JSON.parse(webhook.body);
  expect(parsedPayload.autoReplyScheduled).toBe(true);

  const { host, lines } = memoryHost();
  const store = new Store(host);
  await store.putLink("contact", { rondyrFormId: publicId, recipients: ["team@example.com"] });
  await store.putLayout(layout);
  await store.putOrigin(intake.submissionId, {
    formSlug: "contact",
    recordedAt: Date.now(),
    autoReply: { subject: "EmDash auto-reply", text: "Should be skipped" },
  });

  const sent: Array<{ readonly to: string; readonly subject: string; readonly text: string }> = [];
  const outcome = await receiveWebhook(
    {
      ...host,
      email: {
        send: async (message) => {
          sent.push(message);
        },
      },
      input: new TextEncoder().encode(webhook.body),
      request: { headers: new Headers(webhook.headers) },
    },
    [secret],
    Date.now(),
  );
  expect(outcome).toEqual({ status: 200, emailed: 1 });
  expect(sent.map(({ to }) => to)).toEqual(["team@example.com"]);
  expect(lines).toContainEqual({
    level: "info",
    message: "Skipped EmDash auto-reply because Rondyr scheduled one",
    data: { deliveryId: parsedPayload.deliveryId },
  });
});

it("keeps the EmDash plugin locales in sync with Rondyr's supported languages", () => {
  expect([...pluginLanguages]).toEqual([...rondyrLanguages]);
});
