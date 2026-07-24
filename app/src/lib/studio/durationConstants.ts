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
