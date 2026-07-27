/** @commercial Rinkside surface — see app/rinkside/README.md */

export const MIN_SLOT_WEIGHT = 0.22

/** Shift flex weight across a pane boundary from pointer drag. */
export function applyPaneResize(
  weights: readonly number[],
  boundaryIndex: number,
  deltaPx: number,
  totalHeightPx: number,
): number[] {
  if (boundaryIndex < 0 || boundaryIndex >= weights.length - 1 || totalHeightPx <= 0) {
    return [...weights]
  }
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)
  const deltaWeight = (deltaPx / totalHeightPx) * totalWeight
  const next = [...weights]
  let upper = next[boundaryIndex] + deltaWeight
  let lower = next[boundaryIndex + 1] - deltaWeight

  if (upper < MIN_SLOT_WEIGHT) {
    const shortfall = MIN_SLOT_WEIGHT - upper
    upper = MIN_SLOT_WEIGHT
    lower -= shortfall
  }
  if (lower < MIN_SLOT_WEIGHT) {
    const shortfall = MIN_SLOT_WEIGHT - lower
    lower = MIN_SLOT_WEIGHT
    upper -= shortfall
  }

  next[boundaryIndex] = Math.max(MIN_SLOT_WEIGHT, upper)
  next[boundaryIndex + 1] = Math.max(MIN_SLOT_WEIGHT, lower)
  return next
}
