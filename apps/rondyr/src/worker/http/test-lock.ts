import { Effect, Schema } from "effect";

/** The target had its number of tests for the minute. */
export class TestLimited extends Schema.TaggedError<
  TestLimited,
  { readonly brand: unique symbol }
>()("TestLimited", {}) {}

/** A test of this target is running in this Worker instance. */
export class TestRunning extends Schema.TaggedError<
  TestRunning,
  { readonly brand: unique symbol }
>()("TestRunning", {}) {}

/** In-memory per-target concurrency guard for test sends inside one Worker instance. */
export function testConcurrencyGuard() {
  const testing = new Set<string>();
  const claim = (targetId: string) =>
    Effect.suspend(() => {
      if (testing.has(targetId)) return Effect.fail(TestRunning.make());
      testing.add(targetId);
      return Effect.void;
    });
  const release = (targetId: string) =>
    Effect.sync(() => {
      testing.delete(targetId);
    });
  return {
    withLock: <A, E, R>(targetId: string, run: () => Effect.Effect<A, E, R>) =>
      Effect.acquireUseRelease(claim(targetId), run, () => release(targetId)),
  };
}
