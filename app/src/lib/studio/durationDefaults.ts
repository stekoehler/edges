/** Canonical event duration defaults + resolver (WP-D). */

import { defaultDurationForToken, resolveExpressionsCatalogue } from '../data/expressions'
import { resolveTurnsCatalogue } from '../data/registry'
import type { ProgramEvent } from '../types'
import {
  CANONICAL_DURATION_DEFAULTS,
  ELEMENT_TYPE_DURATION_DEFAULTS,
  TURN_DURATION_CODE_OVERRIDES,
  TURN_DURATION_DIFFICULT_SEC,
  TURN_DURATION_SIMPLE_SEC,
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

/** Shipped default for a jump/spin element by its `type` — undefined for an unrecognized type. */
export function defaultElementTypeDurationSec(type: string | undefined): number | undefined {
  if (!type) return undefined
  return ELEMENT_TYPE_DURATION_DEFAULTS[type]
}

/**
 * Shipped default for a turn/step by its catalogue difficulty tier — undefined when the code
 * isn't in the turns catalogue (custom/unknown codes fall through to the flat kind default).
 */
export function defaultTurnDurationSec(code: string | undefined): number | undefined {
  if (!code) return undefined
  if (code in TURN_DURATION_CODE_OVERRIDES) return TURN_DURATION_CODE_OVERRIDES[code]
  const cat = resolveTurnsCatalogue()
  if (!cat) return undefined
  const entry = [...cat.turns, ...cat.steps].find((t) => t.code === code)
  if (!entry) return undefined
  return entry.difficult ? TURN_DURATION_DIFFICULT_SEC : TURN_DURATION_SIMPLE_SEC
}

/** Type/difficulty-aware default, between the per-code coach override and the flat kind fallback. */
function smartDefaultDurationSec(
  kind: ProgramEvent['kind'],
  code: string | undefined,
  elementType: string | undefined,
): number | undefined {
  if (kind === 'element') return defaultElementTypeDurationSec(elementType)
  if (kind === 'step' || kind === 'transition') return defaultTurnDurationSec(code)
  return undefined
}

export type PlacementDurationInput = {
  kind: ProgramEvent['kind']
  durationSec?: number
  expressionId?: string
  theatricalDurationSec?: number
  elementCode?: string
  elementType?: string
}

/**
 * Resolve duration for a new placement — explicit payload wins, then per-code coach override,
 * then expression hint, then the type/difficulty-aware shipped default, then the flat kind default.
 */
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
  const smart = smartDefaultDurationSec(input.kind, input.elementCode, input.elementType)
  if (smart != null) return smart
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
  const smart = smartDefaultDurationSec(event.kind, event.element?.code, event.element?.type)
  if (smart != null) return smart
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
