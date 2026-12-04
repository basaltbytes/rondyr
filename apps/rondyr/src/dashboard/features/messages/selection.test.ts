import { assert, it } from "@effect/vitest";

import { noSelection, selectAll, toggleSelection } from "./selection.ts";

const order = ["a", "b", "c", "d", "e"];
const idsOf = (selection: { readonly ids: ReadonlySet<string> }) => [...selection.ids].toSorted();

it("selects a message, then unselects it", () => {
  const one = toggleSelection(noSelection, order, "b", false);
  assert.deepEqual(idsOf(one), ["b"]);
  assert.deepEqual(idsOf(toggleSelection(one, order, "b", false)), []);
});

it("selects the range from the anchor, down or up, and keeps the anchor", () => {
  const anchored = toggleSelection(noSelection, order, "c", false);
  const down = toggleSelection(anchored, order, "e", true);
  assert.deepEqual(idsOf(down), ["c", "d", "e"]);
  const up = toggleSelection(down, order, "a", true);
  assert.deepEqual(idsOf(up), ["a", "b", "c", "d", "e"]);
  assert.strictEqual(up.anchor, "c");
});

it("starts a range from a message that was just unselected", () => {
  const two = toggleSelection(toggleSelection(noSelection, order, "a", false), order, "d", false);
  const unselected = toggleSelection(two, order, "d", false);
  assert.deepEqual(idsOf(toggleSelection(unselected, order, "b", true)), ["a", "b", "c", "d"]);
});

it("selects the message alone when the range has no anchor in the list", () => {
  assert.deepEqual(idsOf(toggleSelection(noSelection, order, "d", true)), ["d"]);
  const gone = { ids: new Set(["z"]), anchor: "z" };
  const alone = toggleSelection(gone, order, "d", true);
  assert.deepEqual(idsOf(alone), ["d", "z"]);
  assert.strictEqual(alone.anchor, "d");
});

it("selects every message of the list", () => {
  assert.deepEqual(idsOf(selectAll(order)), order);
});
