/** Canonical event duration defaults + resolver (WP-D). */

import { defaultDurationForToken, resolveExpressionsCatalogue } from '../data/expressions'
import type { ProgramEvent } from '../types'
import {
  CANONICAL_DURATION_DEFAULTS,
  type DurationDefaults,
  type DurationKind,
  type ElementDurationOverrides,
} from './durationConstants'

export { CANONICAL_DURATION_DEFAULTS, type DurationDefaults, type DurationKind, type ElementDurationOverrides } from './durationConstants'

let runtimeDefaults: DurationDefaults = { ...CANONICAL_DURATION_DEFAULTS }
let runtimeElementDurations: ElementDurationOverrides = {}

/** Sync in-memory defaults from preferences store (called by durationPrefs). */
export function setRuntimeDurationDefaults(next: DurationDefaults): void {
  runtimeDefaults = { ...next }
}

/** Sync per-element-code overrides from preferences store. */
export function setRuntimeElementDurationOverrides(next: ElementDurationOverrides): void {
  runtimeElementDurations = { ...next }
}

export function resolveDurationDefaults(overrides?: Partial<DurationDefaults>): DurationDefaults {
  return { ...runtimeDefaults, ...overrides }
}

export function resolveElementDurationOverrides(
  overrides?: ElementDurationOverrides,
): ElementDurationOverrides {
  return { ...runtimeElementDurations, ...overrides }
}

export function elementDurationOverrideSec(
  code: string | undefined,
  overrides?: ElementDurationOverrides,
): number | undefined {
  if (!code) return undefined
  const normalized = code.trim()
  if (!normalized) return undefined
  const map = resolveElementDurationOverrides(overrides)
  return map[normalized]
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
  elementCode?: string
}

/** Resolve duration for a new placement — explicit payload wins, then per-code override, then expression hint, then coach kind defaults. */
export function defaultDurationForPlacement(
  input: PlacementDurationInput,
  overrides?: Partial<DurationDefaults>,
  elementOverrides?: ElementDurationOverrides,
): number {
  if (input.durationSec != null) return input.durationSec
  if (input.theatricalDurationSec != null) return input.theatricalDurationSec
  const codeDur = elementDurationOverrideSec(input.elementCode, elementOverrides)
  if (codeDur != null) return codeDur
  if (input.expressionId) {
    const token = resolveExpressionsCatalogue().tokens.find((t) => t.id === input.expressionId)
    if (token) return defaultDurationForToken(token)
  }
  return defaultDurationSec(input.kind, overrides)
}

/** Read path: explicit event duration or resolver fallback (legacy events without durationSec). */
export function eventDurationSec(
  event: Pick<ProgramEvent, 'kind' | 'time' | 'expressionId' | 'element'>,
  overrides?: Partial<DurationDefaults>,
  elementOverrides?: ElementDurationOverrides,
): number {
  if (event.time.durationSec != null) return event.time.durationSec
  const codeDur = elementDurationOverrideSec(event.element?.code, elementOverrides)
  if (codeDur != null) return codeDur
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

export function elementDurationOverridesAtDefaults(current: ElementDurationOverrides): boolean {
  return Object.keys(current).length === 0
}
