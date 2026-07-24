/** ChSq compile from linked choreo moves — mirrors step_sequence.py / stepSequence.ts */

import { elementValue } from './score'
import { containerDurationSec, movementChildDurationSec } from '../studio/durationDefaults'
import type { ProgramDocument, ProgramEvent, SkaterState } from '../types'

export const CHSQ_CODE = 'ChSq1'

export interface ChSqAssessment {
  distinctMovements: number
  movementKeys: string[]
  code: typeof CHSQ_CODE
  valid: boolean
  warnings: string[]
}

export function choreoMoveKey(event: { expressionId?: string; label?: string }): string | null {
  const id = event.expressionId?.trim()
  if (id) return id
  const label = event.label?.trim()
  return label || null
}

export function isCompileableChoreoEvent(event: ProgramEvent): boolean {
  return event.kind === 'choreo' && choreoMoveKey(event) != null
}

export function childChoreoMovesForSequence(
  events: ProgramEvent[],
  sequenceId: string,
): ProgramEvent[] {
  return events
    .filter((e) => e.choreoSequenceRef === sequenceId && isCompileableChoreoEvent(e))
    .sort((a, b) => a.time.startSec - b.time.startSec)
}

export function isCompiledChoreoSequence(event: ProgramEvent, events: ProgramEvent[]): boolean {
  return (
    event.element?.type === 'choreo_sequence' &&
    childChoreoMovesForSequence(events, event.id).length > 0
  )
}

export function isUnlinkedCompileableChoreo(event: ProgramEvent): boolean {
  return isCompileableChoreoEvent(event) && !event.choreoSequenceRef
}

export function listCompiledChoreoSequences(events: ProgramEvent[]): ProgramEvent[] {
  return events.filter((e) => isCompiledChoreoSequence(e, events))
}

export function assessChSqFromMoves(moves: ProgramEvent[]): ChSqAssessment {
  const keys: string[] = []
  const warnings: string[] = []
  for (const m of moves) {
    const key = choreoMoveKey(m)
    if (key && !keys.includes(key)) keys.push(key)
  }
  if (moves.length < 2) {
    warnings.push('Choreographic sequence needs at least two movements.')
  } else if (keys.length < 2) {
    warnings.push('ISU requires at least two different choreographic movements.')
  }
  return {
    distinctMovements: keys.length,
    movementKeys: keys,
    code: CHSQ_CODE,
    valid: moves.length >= 2 && keys.length >= 2,
    warnings,
  }
}

export interface ChoreoSequenceContainerPatch {
  code: string
  label: string
  plannedBaseValue?: number
  startSec: number
  durationSec: number
  entry?: SkaterState
  exit?: SkaterState
  assessment: ChSqAssessment
}

export function choreoSequenceContainerPatch(
  events: ProgramEvent[],
  containerId: string,
  doc: ProgramDocument,
): ChoreoSequenceContainerPatch | null {
  const container = events.find((e) => e.id === containerId)
  if (!container?.element || container.element.type !== 'choreo_sequence') return null

  const children = childChoreoMovesForSequence(events, containerId)
  const assessment = assessChSqFromMoves(children)

  if (!children.length) {
    return {
      code: CHSQ_CODE,
      label: CHSQ_CODE,
      plannedBaseValue: elementValue(CHSQ_CODE, doc) ?? undefined,
      startSec: container.time.startSec,
      durationSec: containerDurationSec(container),
      assessment,
    }
  }

  const spanStart = children[0].time.startSec
  const spanEnd = Math.max(
    ...children.map((m) => m.time.startSec + movementChildDurationSec(m)),
  )
  const durationSec = Math.max(1.2, Math.round((spanEnd - spanStart) * 10) / 10)
  const bv = elementValue(CHSQ_CODE, doc) ?? undefined

  return {
    code: CHSQ_CODE,
    label: CHSQ_CODE,
    plannedBaseValue: bv,
    startSec: spanStart,
    durationSec,
    entry: children[0].entry,
    exit: children[children.length - 1].exit ?? children[children.length - 1].entry,
    assessment,
  }
}

function containerNeedsPatch(container: ProgramEvent, patch: ChoreoSequenceContainerPatch): boolean {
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

function collectChoreoSequenceContainerIds(events: ProgramEvent[]): Set<string> {
  const ids = new Set<string>()
  for (const e of events) {
    if (e.element?.type === 'choreo_sequence') ids.add(e.id)
    if (e.choreoSequenceRef) ids.add(e.choreoSequenceRef)
  }
  return ids
}

/** Auto-derive ChSq1 BV and timeline span from linked choreo moves. */
export function applyChoreoSequenceSync(doc: ProgramDocument): ProgramDocument {
  const validContainerIds = new Set(
    doc.events.filter((e) => e.element?.type === 'choreo_sequence').map((e) => e.id),
  )

  let events = doc.events.map((e) => {
    if (!e.choreoSequenceRef || validContainerIds.has(e.choreoSequenceRef)) return e
    const { choreoSequenceRef: _drop, ...rest } = e
    return rest
  })

  const containerIds = collectChoreoSequenceContainerIds(events)
  if (!containerIds.size) {
    return events === doc.events ? doc : { ...doc, events }
  }

  let changed = events !== doc.events

  for (const cid of containerIds) {
    const patch = choreoSequenceContainerPatch(events, cid, doc)
    if (!patch) continue
    const idx = events.findIndex((e) => e.id === cid)
    if (idx < 0) continue
    const container = events[idx]
    if (!containerNeedsPatch(container, patch)) continue
    const el = container.element!
    events = events.map((e, i) =>
      i === idx
        ? {
            ...e,
            label: patch.label,
            time: { ...e.time, startSec: patch.startSec, durationSec: patch.durationSec },
            entry: patch.entry ?? e.entry,
            exit: patch.exit ?? e.exit,
            element: {
              ...el,
              code: patch.code,
              type: 'choreo_sequence' as const,
              plannedBaseValue: patch.plannedBaseValue,
            },
          }
        : e,
    )
    changed = true
  }

  return changed ? { ...doc, events } : doc
}
