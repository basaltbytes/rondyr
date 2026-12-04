import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { Schema } from "effect";

import {
  AutoReplyRequestError,
  AutoReplySettings,
  type SaveAutoReply,
} from "@rondyr/deliveries/auto-reply";
import { EmailLanguage } from "@rondyr/deliveries/email";
import { TargetTestResult } from "@rondyr/deliveries/history";

import { organizationPath, refusalOf, requestJson } from "./request.ts";

export type { AutoReplyRequestError, AutoReplySettings, EmailLanguage, SaveAutoReply };
export type TargetTestResult = typeof TargetTestResult.Type;

export const autoReplyLanguages = EmailLanguage.literals;

export const isAutoReplyLanguage = Schema.is(EmailLanguage);

const MaybeAutoReplySettings = Schema.NullOr(AutoReplySettings);
const refusal = AutoReplyRequestError;

/** The typed refusal returned by the auto-reply API, if any. */
export function autoReplyRefusalOf(cause: unknown) {
  return refusalOf(cause, AutoReplyRequestError);
}

const formAutoReply = (
  organizationId: string,
  publicId: string,
  ...segments: ReadonlyArray<string>
) => organizationPath(organizationId, "forms", publicId, "auto-reply", ...segments);

/** The form's auto-reply configuration, or null if not yet configured. */
export function autoReplyQuery(organizationId: string, publicId: string) {
  return queryOptions({
    queryKey: [organizationId, "forms", publicId, "auto-reply"] as const,
    queryFn: ({ signal }) =>
      requestJson(formAutoReply(organizationId, publicId), MaybeAutoReplySettings, { signal }),
  });
}

/** Save or disable a form's auto-reply settings, updating the cached configuration. */
export function saveAutoReplyMutation(organizationId: string, publicId: string) {
  return mutationOptions({
    mutationFn: (input: SaveAutoReply) =>
      requestJson(formAutoReply(organizationId, publicId), AutoReplySettings, {
        method: "PUT",
        json: input,
        refusal,
      }),
    onSuccess: (saved, _input, _context, { client }) =>
      client.setQueryData(autoReplyQuery(organizationId, publicId).queryKey, saved),
  });
}

/** Send one plain-text test auto-reply with sample data to the signed-in admin's account email. */
export function testAutoReply(organizationId: string, publicId: string) {
  return requestJson(formAutoReply(organizationId, publicId, "test"), TargetTestResult, {
    method: "POST",
    refusal,
  });
}
