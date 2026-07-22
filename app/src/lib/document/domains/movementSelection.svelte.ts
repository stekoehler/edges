/** Shift multi-select on timeline clips — Svelte 5 $state (reactive across components). */

export const movementSelect = $state({
  ids: [] as string[],
})

export function toggleMovementSelection(id: string, additive = false) {
  const set = new Set(additive ? movementSelect.ids : [])
  if (set.has(id)) set.delete(id)
  else set.add(id)
  movementSelect.ids = [...set]
}

/** Shift-click: keep anchor (current single selection), then toggle the clicked clip. */
export function shiftExtendMovementSelection(id: string, anchorId?: string | null) {
  const set = new Set(movementSelect.ids)
  if (anchorId) set.add(anchorId)
  if (set.has(id)) set.delete(id)
  else set.add(id)
  movementSelect.ids = [...set]
}

export function clearMovementSelection() {
  movementSelect.ids = []
}

export function removeMovementSelection(id: string) {
  movementSelect.ids = movementSelect.ids.filter((x) => x !== id)
}
