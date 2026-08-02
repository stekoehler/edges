/** Canonical duration default values — no imports (WP-D). */

export const CANONICAL_DURATION_DEFAULTS = {
  element: 1.6,
  step: 2,
  transition: 2,
  movement: 2,
  container: 1.2,
  theatrical: 3,
  choreo: 2.5,
  pose: 2.5,
} as const

export type DurationDefaults = {
  [K in keyof typeof CANONICAL_DURATION_DEFAULTS]: number
}

export type DurationKind = keyof DurationDefaults

/** Coach-local overrides keyed by protocol element code (e.g. 3Lz, StSq3). Sparse — only customized codes stored. */
export type ElementDurationOverrides = Record<string, number>

/**
 * Shipped defaults by element `type` — the flat `element: 1.6` above treated a solo jump and
 * a combination spin identically. Combo/sequence jumps get a touch more than a solo jump for
 * the connector + extra jump(s); spins get materially more since a real spin covers entry,
 * rotations, and (for combo-position/foot-change spins) a reposition — not just a checkout.
 */
export const ELEMENT_TYPE_DURATION_DEFAULTS: Record<string, number> = {
  jump: 1.6,
  jump_combo: 2.3,
  jump_sequence: 2.3,
  spin: 8,
  pair_spin: 8,
}

/**
 * Shipped defaults by turn/step catalogue difficulty tier — the flat `step: 2` above gave a
 * simple connective touch (Toe step, Chasse) the same time as a difficult two-lobe turn.
 */
export const TURN_DURATION_SIMPLE_SEC = 1.0
export const TURN_DURATION_DIFFICULT_SEC = 2.0

/** Per-code exceptions where the difficulty tier alone doesn't capture real duration
 *  (a twizzle travels through multiple rotations, unlike a single-lobe turn). */
export const TURN_DURATION_CODE_OVERRIDES: Record<string, number> = {
  Tw: 2.75,
}
