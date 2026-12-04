import { Schema } from "effect";

import type { IntakeReason } from "../submissions/classification.ts";

export const defaultDailySubmissions = 2_000;

export const defaultDailyClassifications = 1_000;

export const defaultDailyAutoReplies = 100;

export const maxDailySubmissions = 100_000;

export const maxDailyClassifications = 100_000;

export const maxDailyAutoReplies = 100_000;

/**
 * The intake reasons that mark a submission as junk. Junk has its own daily
 * budget, equal to the submission limit, so a wave of it cannot use up the
 * budget of the other submissions. `quota` is not junk: the classification
 * quota quarantines messages that can be real.
 */
export const junkIntakeReasons = [
  "honeypot",
  "turnstile-failed",
  "repetition",
  "blocked-term",
] as const satisfies ReadonlyArray<IntakeReason>;

export const DailyQuotas = Schema.Struct({
  submissions: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: maxDailySubmissions })),
  classifications: Schema.Int.check(
    Schema.isBetween({ minimum: 0, maximum: maxDailyClassifications }),
  ),
  autoReplies: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: maxDailyAutoReplies })),
});
export type DailyQuotas = typeof DailyQuotas.Type;

/** Input for updating daily quotas; omitting `autoReplies` keeps the stored limit. */
export const SaveDailyQuotas = Schema.Struct({
  submissions: DailyQuotas.fields.submissions,
  classifications: DailyQuotas.fields.classifications,
  autoReplies: Schema.optionalKey(DailyQuotas.fields.autoReplies),
});
export type SaveDailyQuotas = typeof SaveDailyQuotas.Type;

/**
 * The outcome of reserving one classification for an organization's current
 * UTC day: `reserved` counted it under the daily limit, `limit-reached` found
 * the day's count at the limit and counted nothing.
 */
export const ClassificationReservation = Schema.Literals(["reserved", "limit-reached"]);
export type ClassificationReservation = typeof ClassificationReservation.Type;

const Used = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0));
/** `junk` counts the stored junk, `submissions` the other stored submissions. */
export const DailyUsage = Schema.Struct({
  day: Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/u)),
  limits: DailyQuotas,
  used: Schema.Struct({
    submissions: Used,
    classifications: Used,
    junk: Used,
    autoReplies: Used,
  }),
});
