/**
 * How close a drawn point must be to an element anchor to count as touching it.
 *
 * One number, one meaning. This governs every "is this point on that element?"
 * decision: snapping while drawing, ending a leg, resolving a leg's target, and
 * truncating on save. Before this module those were four different radii (1.4,
 * 1.47, 1.75, 2.8 m), so a waypoint could be drawn as free — no snap, no
 * highlight — and then be reinterpreted as an element link when saved.
 *
 * Coach-configurable (Config -> Personalization -> Path authoring): dense programs
 * want a smaller radius so transitions can route past nearby elements.
 *
 * Plain module, not a store — pathDraw.ts must stay headless (doctrine R3).
 * studioConfig pushes changes in via setPathSnapRadiusM.
 */

export const PATH_SNAP_RADIUS_DEFAULT_M = 1.4
export const PATH_SNAP_RADIUS_MIN_M = 0.4
export const PATH_SNAP_RADIUS_MAX_M = 3
export const PATH_SNAP_RADIUS_STEP_M = 0.1

/**
 * Tolerance for re-attaching *already stored* geometry whose endpoint has drifted
 * away from its anchor — `repairPathLegs` and playback leg extraction.
 *
 * Deliberately fixed and generous, and deliberately NOT the coach's snap radius:
 * a drifted endpoint is by definition not on its anchor, so recovery must tolerate
 * more slack than authoring does. Lowering this to the authoring radius silently
 * breaks repair of legacy documents (a 2.5 m drift stops being recoverable).
 */
export const PATH_REPAIR_TOLERANCE_M = 2.8

/** Clamp to the supported range and quantize to the stepper's precision. */
export function snapPathSnapRadius(value: number): number {
  if (!Number.isFinite(value)) return PATH_SNAP_RADIUS_DEFAULT_M
  const clamped = Math.min(PATH_SNAP_RADIUS_MAX_M, Math.max(PATH_SNAP_RADIUS_MIN_M, value))
  return Math.round(clamped * 10) / 10
}

let current = PATH_SNAP_RADIUS_DEFAULT_M

export function getPathSnapRadiusM(): number {
  return current
}

export function setPathSnapRadiusM(value: number): void {
  current = snapPathSnapRadius(value)
}

/** Test/headless helper — restore the shipped default. */
export function resetPathSnapRadiusM(): void {
  current = PATH_SNAP_RADIUS_DEFAULT_M
}

export function formatPathSnapRadius(value: number): string {
  return `${value.toFixed(1)} m`
}
