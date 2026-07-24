/** Canonical event duration defaults + resolver (WP-D). */

import { defaultDurationForToken, resolveExpressionsCatalogue } from '../data/expressions'
import type { ProgramEvent } from '../types'
import {
  CANONICAL_DURATION_DEFAULTS,
  type DurationDefaults,
  type DurationKind,
} from './durationConstants'

export { CANONICAL_DURATION_DEFAULTS, type DurationDefaults, type DurationKind } from './durationConstants'

let runtimeDefaults: DurationDefaults = { ...CANONICAL_DURATION_DEFAULTS }

/** Sync in-memory defaults from preferences store (called by durationPrefs). */
export function setRuntimeDurationDefaults(next: DurationDefaults): void {
  runtimeDefaults = { ...next }
}

export function resolveDurationDefaults(overrides?: Partial<DurationDefaults>): DurationDefaults {
  return { ...runtimeDefaults, ...overrides }
}

export function defaultDurationSec(
  kind: ProgramEvent['kind'],
  overrides?: Partial<DurationDefaults>,
): number {
  const d = resolveDurationDefaults(overrides)
  switch (kind) {
    case 'element':
      return d.element
    case 'step':
    case 'transition':
      return d.step
    case 'choreo':
      return d.choreo
    case 'pose':
      return d.pose
    case 'theatrical':
      return d.theatrical
    default:
      return d.movement
  }
}

export type PlacementDurationInput = {
  kind: ProgramEvent['kind']
  durationSec?: number
  expressionId?: string
  theatricalDurationSec?: number
}

/** Resolve duration for a new placement — explicit payload wins, then expression hint, then coach defaults. */
export function defaultDurationForPlacement(
  input: PlacementDurationInput,
  overrides?: Partial<DurationDefaults>,
): number {
  if (input.durationSec != null) return input.durationSec
  if (input.theatricalDurationSec != null) return input.theatricalDurationSec
  if (input.expressionId) {
    const token = resolveExpressionsCatalogue().tokens.find((t) => t.id === input.expressionId)
    if (token) return defaultDurationForToken(token)
  }
  return defaultDurationSec(input.kind, overrides)
}

/** Read path: explicit event duration or resolver fallback (legacy events without durationSec). */
export function eventDurationSec(
  event: Pick<ProgramEvent, 'kind' | 'time' | 'expressionId'>,
  overrides?: Partial<DurationDefaults>,
): number {
  if (event.time.durationSec != null) return event.time.durationSec
  if (event.expressionId) {
    const token = resolveExpressionsCatalogue().tokens.find((t) => t.id === event.expressionId)
    if (token) return defaultDurationForToken(token)
  }
  return defaultDurationSec(event.kind, overrides)
}

export function containerDurationSec(
  container: Pick<ProgramEvent, 'time'>,
  overrides?: Partial<DurationDefaults>,
): number {
  return container.time.durationSec ?? resolveDurationDefaults(overrides).container
}

export function movementChildDurationSec(
  child: Pick<ProgramEvent, 'time'>,
  overrides?: Partial<DurationDefaults>,
): number {
  return child.time.durationSec ?? resolveDurationDefaults(overrides).movement
}

export function durationDefaultsAtDefaults(current: DurationDefaults): boolean {
  return (Object.keys(CANONICAL_DURATION_DEFAULTS) as DurationKind[]).every(
    (key) => current[key] === CANONICAL_DURATION_DEFAULTS[key],
  )
}
