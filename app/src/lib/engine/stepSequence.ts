/** StSq level derivation from notated turns — mirrors scripts/step_sequence.py */

import type { TurnsCatalogue } from '../data/registry'
import { resolveTurnsCatalogue } from '../data/registry'
import { elementValue, DEFAULT_PLANNED_GOE } from './score'
import { containerDurationSec, movementChildDurationSec } from '../studio/durationDefaults'
import type { ProgramDocument, ProgramEvent, SkaterState } from '../types'

export type SkateDirection = 'CCW' | 'CW'

export interface TurnNotation {
  code: string
  foot: string
  edge: string
  direction: SkateDirection
}

export type StSqLevel = 'B' | '2' | '3' | '4'

export interface StSqAssessment {
  difficultCount: number
  difficultTypes: string[]
  bothDirectionTypes: string[]
  level: StSqLevel
  code: string
}

export function isCompileableTurnEvent(event: ProgramEvent): boolean {
  if (!['step', 'transition'].includes(event.kind)) return false
  return Boolean(turnCodeFromEvent(event))
}

export function turnCodeFromEvent(event: ProgramEvent): string {
  return event.element?.code ?? event.label ?? ''
}

export function directionFromState(state?: SkaterState): SkateDirection | null {
  if (!state || state.facing == null) return null
  return state.facing >= 0 ? 'CCW' : 'CW'
}

export function turnNotationFromEvent(event: ProgramEvent): TurnNotation {
  const state = event.entry ?? event.exit
  return {
    code: turnCodeFromEvent(event),
    foot: state?.foot ?? 'L',
    edge: state?.edge ?? 'FO',
    direction: directionFromState(state) ?? 'CCW',
  }
}

export function childTurnsForSequence(
  events: ProgramEvent[],
  sequenceId: string,
): ProgramEvent[] {
  return events
    .filter((e) => e.stepSequenceRef === sequenceId && isCompileableTurnEvent(e))
    .sort((a, b) => a.time.startSec - b.time.startSec)
}

/** StSq container built from linked movement turns — hide rink marker; turns are the canvas truth. */
export function isCompiledStepSequence(
  event: ProgramEvent,
  events: ProgramEvent[],
): boolean {
  return (
    event.element?.type === 'step_sequence' &&
    childTurnsForSequence(events, event.id).length > 0
  )
}

/** Turn can be linked into a step sequence (not already in another container). */
export function isUnlinkedCompileableTurn(event: ProgramEvent): boolean {
  return isCompileableTurnEvent(event) && !event.stepSequenceRef
}

export function listCompiledStepSequences(events: ProgramEvent[]): ProgramEvent[] {
  return events.filter((e) => isCompiledStepSequence(e, events))
}

export function assessStSqLevel(
  turns: TurnNotation[],
  rules: NonNullable<TurnsCatalogue['stepSequenceRules']>,
  seqPrefix = 'StSq',
): StSqAssessment {
  const diffTurn = new Set(rules.difficultTurns)
  const diffStep = new Set(rules.difficultSteps)
  const min = rules.minDifficultForFullLevel

  const difficult = turns.filter((t) => diffTurn.has(t.code) || diffStep.has(t.code))
  const types = new Set(difficult.map((t) => t.code))
  const byDir: Record<SkateDirection, Set<string>> = { CCW: new Set(), CW: new Set() }
  for (const t of difficult) {
    if (diffTurn.has(t.code)) byDir[t.direction].add(t.code)
  }
  const bothDirs = [...byDir.CCW].filter((c) => byDir.CW.has(c))
  const n = difficult.length

  let level: StSqAssessment['level']
  if (n < 5) level = 'B'
  else if (n < 8) level = '2'
  else if (n < min) level = '3'
  else level = bothDirs.length >= 1 && types.size >= 5 ? '4' : '3'

  return {
    difficultCount: n,
    difficultTypes: [...types].sort(),
    bothDirectionTypes: bothDirs.sort(),
    level,
    code: `${seqPrefix}${level}`,
  }
}

export function assessStSqFromEvents(
  events: ProgramEvent[],
  catalogue?: TurnsCatalogue | null,
  seqPrefix = 'StSq',
): StSqAssessment | null {
  const cat = catalogue ?? resolveTurnsCatalogue()
  const rules = cat?.stepSequenceRules
  if (!rules) return null
  const turns = events.map(turnNotationFromEvent)
  if (!turns.length) return null
  return assessStSqLevel(turns, rules, seqPrefix)
}

export function seqPrefixFromCode(code: string): 'StSq' | 'ChSq' | 'Cho' {
  if (code.startsWith('ChSq')) return 'ChSq'
  if (code.startsWith('Cho')) return 'Cho'
  return 'StSq'
}

export interface StepSequenceContainerPatch {
  code: string
  label: string
  plannedBaseValue?: number
  startSec: number
  durationSec: number
  entry?: SkaterState
  exit?: SkaterState
  /** What the turns actually support, regardless of `levelOverride` — for the "auto: X" readout. */
  autoLevel?: StSqAssessment['level']
}

/**
 * Derive protocol fields for a step_sequence container from its linked turns.
 * A coach-set `levelOverride` (StSq only — ChSq/Cho have no level) replaces the assessed
 * level in the resulting code/BV; `autoLevel` always carries what the turns really support,
 * so the UI can show both.
 */
export function stepSequenceContainerPatch(
  events: ProgramEvent[],
  containerId: string,
  doc: ProgramDocument,
): StepSequenceContainerPatch | null {
  const container = events.find((e) => e.id === containerId)
  if (!container?.element || container.element.type !== 'step_sequence') return null

  const children = childTurnsForSequence(events, containerId)
  const prefix = seqPrefixFromCode(container.element.code)
  const override = prefix === 'StSq' ? container.element.levelOverride : undefined

  if (!children.length) {
    const level = override ?? 'B'
    const fallbackCode = `${prefix}${level}`
    return {
      code: fallbackCode,
      label: fallbackCode,
      plannedBaseValue: elementValue(fallbackCode, doc) ?? undefined,
      startSec: container.time.startSec,
      durationSec: containerDurationSec(container),
      autoLevel: prefix === 'StSq' ? 'B' : undefined,
    }
  }

  const assessment = assessStSqFromEvents(children, null, prefix)
  if (!assessment) return null

  const spanStart = children[0].time.startSec
  const spanEnd = Math.max(
    ...children.map((t) => t.time.startSec + movementChildDurationSec(t)),
  )
  const durationSec = Math.max(1.2, Math.round((spanEnd - spanStart) * 10) / 10)
  const code = override ? `${prefix}${override}` : assessment.code
  const bv = elementValue(code, doc) ?? undefined

  return {
    code,
    label: code,
    plannedBaseValue: bv,
    startSec: spanStart,
    durationSec,
    entry: children[0].entry,
    exit: children[children.length - 1].exit ?? children[children.length - 1].entry,
    autoLevel: prefix === 'StSq' ? assessment.level : undefined,
  }
}

function containerNeedsPatch(
  container: ProgramEvent,
  patch: StepSequenceContainerPatch,
): boolean {
  const el = container.element
  const entrySame =
    JSON.stringify(container.entry?.pos) === JSON.stringify(patch.entry?.pos) &&
    container.entry?.foot === patch.entry?.foot &&
    container.entry?.edge === patch.entry?.edge
  const exitSame =
    JSON.stringify(container.exit?.pos) === JSON.stringify(patch.exit?.pos) &&
    container.exit?.foot === patch.exit?.foot &&
    container.exit?.edge === patch.exit?.edge
  return (
    el?.code !== patch.code ||
    el?.plannedBaseValue !== patch.plannedBaseValue ||
    container.label !== patch.label ||
    container.time.startSec !== patch.startSec ||
    container.time.durationSec !== patch.durationSec ||
    !entrySame ||
    !exitSame
  )
}

function collectStepSequenceContainerIds(events: ProgramEvent[]): Set<string> {
  const ids = new Set<string>()
  for (const e of events) {
    if (e.element?.type === 'step_sequence') ids.add(e.id)
    if (e.stepSequenceRef) ids.add(e.stepSequenceRef)
  }
  return ids
}

/** Auto-derive StSq/ChSq code, BV, and timeline span from linked movement turns. */
export function applyStepSequenceSync(doc: ProgramDocument): ProgramDocument {
  const validContainerIds = new Set(
    doc.events
      .filter((e) => e.element?.type === 'step_sequence')
      .map((e) => e.id),
  )

  let events = doc.events.map((e) => {
    if (!e.stepSequenceRef || validContainerIds.has(e.stepSequenceRef)) return e
    const { stepSequenceRef: _drop, ...rest } = e
    return rest
  })

  const containerIds = collectStepSequenceContainerIds(events)
  if (!containerIds.size) {
    return events === doc.events ? doc : { ...doc, events }
  }

  let changed = events !== doc.events

  for (const cid of containerIds) {
    if (!validContainerIds.has(cid)) continue
    const patch = stepSequenceContainerPatch(events, cid, doc)
    if (!patch) continue
    const container = events.find((e) => e.id === cid)
    if (!container?.element) continue
    if (!containerNeedsPatch(container, patch)) continue

    changed = true
    events = events.map((e) => {
      if (e.id !== cid || !e.element) return e
      return {
        ...e,
        label: patch.label,
        time: { ...e.time, startSec: patch.startSec, durationSec: patch.durationSec },
        entry: patch.entry ?? e.entry,
        exit: patch.exit ?? e.exit,
        element: {
          ...e.element,
          code: patch.code,
          type: 'step_sequence',
          plannedBaseValue: patch.plannedBaseValue,
          plannedGOE: e.element.plannedGOE ?? DEFAULT_PLANNED_GOE,
        },
      }
    })
  }

  if (!changed) return doc
  return {
    ...doc,
    events: [...events].sort((a, b) => a.time.startSec - b.time.startSec),
  }
}

export function refreshStepSequenceFromChildren(
  doc: ProgramDocument,
  sequenceEvent: ProgramEvent,
): { code: string; plannedBaseValue?: number } | null {
  const children = childTurnsForSequence(doc.events, sequenceEvent.id)
  if (!children.length) return null
  const prefix = seqPrefixFromCode(sequenceEvent.element?.code ?? 'StSq')
  const assessment = assessStSqFromEvents(children, null, prefix)
  if (!assessment) return null
  return { code: assessment.code }
}

/** Golden notated sequence — parity with scripts/step_sequence.py GOLDEN_SEQ */
export const GOLDEN_NOTATIONS: TurnNotation[] = [
  { code: 'Br', foot: 'L', edge: 'FO', direction: 'CCW' },
  { code: 'Ro', foot: 'L', edge: 'BO', direction: 'CCW' },
  { code: 'Co', foot: 'R', edge: 'BI', direction: 'CW' },
  { code: 'Tw', foot: 'R', edge: 'FI', direction: 'CW' },
  { code: 'Lo', foot: 'L', edge: 'BO', direction: 'CCW' },
  { code: 'ChO', foot: 'R', edge: 'BI', direction: 'CCW' },
  { code: 'Mo', foot: 'L', edge: 'FI', direction: 'CW' },
  { code: 'Br', foot: 'R', edge: 'FO', direction: 'CW' },
  { code: 'Co', foot: 'L', edge: 'BO', direction: 'CCW' },
  { code: 'Tw', foot: 'L', edge: 'FI', direction: 'CCW' },
  { code: 'Ro', foot: 'R', edge: 'BI', direction: 'CW' },
  { code: 'Lo', foot: 'R', edge: 'FO', direction: 'CW' },
  { code: '3T', foot: 'L', edge: 'FO', direction: 'CCW' },
]
