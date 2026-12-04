/** The selected messages of a list, and where a range starts. */
export interface Selection {
  readonly ids: ReadonlySet<string>;
  /** The last message selected or unselected one at a time: a range starts from it. */
  readonly anchor: string | null;
}

export const noSelection: Selection = { ids: new Set(), anchor: null };

/**
 * Selects a message, or unselects it. With `range`, selects every message of the list
 * from the anchor to this one instead, both included, and keeps the anchor, so a second
 * range starts from the same message. A range without an anchor in the list selects
 * the message alone.
 */
export function toggleSelection(
  selection: Selection,
  order: ReadonlyArray<string>,
  id: string,
  range: boolean,
): Selection {
  const ids = new Set(selection.ids);
  const from = range && selection.anchor !== null ? order.indexOf(selection.anchor) : -1;
  const to = order.indexOf(id);
  if (from >= 0 && to >= 0) {
    for (const between of order.slice(Math.min(from, to), Math.max(from, to) + 1)) {
      ids.add(between);
    }
    return { ids, anchor: selection.anchor };
  }
  if (range || !ids.has(id)) ids.add(id);
  else ids.delete(id);
  return { ids, anchor: id };
}

/** Every message of the list. */
export function selectAll(order: ReadonlyArray<string>): Selection {
  return { ids: new Set(order), anchor: null };
}
