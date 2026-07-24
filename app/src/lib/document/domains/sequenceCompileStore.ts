/** StSq / ChSq compile and container refresh — movement-lane → timeline containers. */

import { get } from 'svelte/store'

import { elementValue, DEFAULT_PLANNED_GOE } from '../../engine/score'
import { containerDurationSec, movementChildDurationSec } from '../../studio/durationDefaults'
import {
  assessChSqFromMoves,
  childChoreoMovesForSequence,
  CHSQ_CODE,
  isCompileableChoreoEvent,
  isCompiledChoreoSequence,
  isUnlinkedCompileableChoreo,
} from '../../engine/choreoSequence'
import {
  assessStSqFromEvents,
  childTurnsForSequence,
  isCompileableTurnEvent,
  isCompiledStepSequence,
  isUnlinkedCompileableTurn,
  seqPrefixFromCode,
} from '../../engine/stepSequence'
import { nextEventId } from '../../studio/placement'
import { syncProgramIceCoverage } from '../../studio/syncProgramIceCoverage'
import type { ProgramEvent } from '../../types'
import { program, updateProgram } from '../core'
import { flashPlacementNotice } from './placementStore'
import { selectedId } from './selectionStore'
import { clearMovementSelection } from './movementSelection.svelte'

export function compileStepSequence(
  turnEventIds: string[],
  options?: { containerId?: string; seqType?: 'StSq' | 'ChSq'; silent?: boolean },
) {
  const doc = get(program)
  if (!doc || turnEventIds.length < 2) return null

  const turns = turnEventIds
    .map((id) => doc.events.find((e) => e.id === id))
    .filter((e): e is ProgramEvent => !!e && isCompileableTurnEvent(e))
    .sort((a, b) => a.time.startSec - b.time.startSec)

  if (turns.length < 2) return null

  let seqPrefix: 'StSq' | 'ChSq' | 'Cho' = options?.seqType ?? 'StSq'
  let containerId = options?.containerId ?? null

  if (!containerId) {
    const refs = turns.map((t) => t.stepSequenceRef).filter(Boolean) as string[]
    if (refs.length === turns.length && new Set(refs).size === 1) {
      containerId = refs[0]
    }
  }

  if (containerId) {
    const existing = doc.events.find((e) => e.id === containerId)
    if (existing?.element?.type !== 'step_sequence') {
      containerId = null
    } else {
      if (existing.element.code) seqPrefix = seqPrefixFromCode(existing.element.code)
      const mergedIds = [
        ...new Set([
          ...turnEventIds,
          ...childTurnsForSequence(doc.events, containerId).map((t) => t.id),
        ]),
      ]
      const mergedTurns = mergedIds
        .map((id) => doc.events.find((e) => e.id === id))
        .filter((e): e is ProgramEvent => !!e && isCompileableTurnEvent(e))
        .sort((a, b) => a.time.startSec - b.time.startSec)
      if (mergedTurns.length >= 2) {
        turns.length = 0
        turns.push(...mergedTurns)
      }
    }
  }

  const assessment = assessStSqFromEvents(turns, null, seqPrefix)
  if (!assessment) return null

  const code = assessment.code

  const spanStart = turns[0].time.startSec
  const spanEnd = Math.max(
    ...turns.map((t) => t.time.startSec + movementChildDurationSec(t)),
  )
  const durationSec = Math.max(1.2, Math.round((spanEnd - spanStart) * 10) / 10)
  const turnIdSet = new Set(turns.map((t) => t.id))

  updateProgram((d) => {
    const bv = elementValue(code, d) ?? undefined
    let events = [...d.events]

    if (containerId) {
      events = events.map((e) => {
        if (e.id !== containerId || !e.element) return e
        return {
          ...e,
          kind: 'element' as const,
          label: code,
          time: { ...e.time, startSec: spanStart, durationSec },
          entry: turns[0].entry ?? e.entry,
          exit: turns[turns.length - 1].exit ?? turns[turns.length - 1].entry ?? e.exit,
          element: {
            ...e.element,
            code,
            type: 'step_sequence',
            plannedBaseValue: bv,
            plannedGOE: e.element.plannedGOE ?? DEFAULT_PLANNED_GOE,
          },
        }
      })
    } else {
      containerId = nextEventId(events)
      const container: ProgramEvent = {
        id: containerId,
        kind: 'element',
        label: code,
        time: { startSec: spanStart, durationSec },
        entry: turns[0].entry,
        exit: turns[turns.length - 1].exit ?? turns[turns.length - 1].entry,
        element: {
          code,
          type: 'step_sequence',
          plannedBaseValue: bv,
          plannedGOE: DEFAULT_PLANNED_GOE,
        },
      }
      events.push(container)
    }

    events = events.map((e) => {
      if (e.stepSequenceRef === containerId && !turnIdSet.has(e.id)) {
        const { stepSequenceRef: _drop, ...rest } = e
        return rest
      }
      if (turnIdSet.has(e.id)) {
        return { ...e, stepSequenceRef: containerId! }
      }
      return e
    })

    return {
      ...d,
      events: events.sort((a, b) => a.time.startSec - b.time.startSec),
    }
  })

  if (containerId) {
    selectedId.set(containerId)
    clearMovementSelection()
    if (!options?.silent) {
      flashPlacementNotice(`Compiled ${code} from ${turns.length} turns`)
    }
    syncProgramIceCoverage()
  }
  return containerId
}

/** Link new movement turns into an existing compiled step sequence. */
export function addTurnsToStepSequence(containerId: string, turnEventIds: string[]): boolean {
  const doc = get(program)
  if (!doc || !turnEventIds.length) return false

  const container = doc.events.find((e) => e.id === containerId)
  if (!container || !isCompiledStepSequence(container, doc.events)) return false

  const eligible = turnEventIds.filter((id) => {
    const e = doc.events.find((ev) => ev.id === id)
    return e && isUnlinkedCompileableTurn(e)
  })
  if (!eligible.length) return false

  const existing = childTurnsForSequence(doc.events, containerId)
  const merged = [...new Set([...existing.map((t) => t.id), ...eligible])]
  if (merged.length < 2) return false

  const result = compileStepSequence(merged, { containerId, silent: true })
  if (result) {
    const code =
      get(program)?.events.find((e) => e.id === containerId)?.element?.code ?? 'StSq'
    flashPlacementNotice(
      `Added ${eligible.length} turn${eligible.length > 1 ? 's' : ''} to ${code}`,
    )
  }
  return Boolean(result)
}

export function compileChoreoSequence(
  moveEventIds: string[],
  options?: { containerId?: string; silent?: boolean },
) {
  const doc = get(program)
  if (!doc || moveEventIds.length < 2) return null

  const moves = moveEventIds
    .map((id) => doc.events.find((e) => e.id === id))
    .filter((e): e is ProgramEvent => !!e && isCompileableChoreoEvent(e))
    .sort((a, b) => a.time.startSec - b.time.startSec)

  if (moves.length < 2) return null

  let containerId = options?.containerId ?? null

  if (!containerId) {
    const refs = moves.map((m) => m.choreoSequenceRef).filter(Boolean) as string[]
    if (refs.length === moves.length && new Set(refs).size === 1) {
      containerId = refs[0]
    }
  }

  if (containerId) {
    const existing = doc.events.find((e) => e.id === containerId)
    if (existing?.element?.type !== 'choreo_sequence') {
      containerId = null
    } else {
      const mergedIds = [
        ...new Set([
          ...moveEventIds,
          ...childChoreoMovesForSequence(doc.events, containerId).map((m) => m.id),
        ]),
      ]
      const mergedMoves = mergedIds
        .map((id) => doc.events.find((e) => e.id === id))
        .filter((e): e is ProgramEvent => !!e && isCompileableChoreoEvent(e))
        .sort((a, b) => a.time.startSec - b.time.startSec)
      if (mergedMoves.length >= 2) {
        moves.length = 0
        moves.push(...mergedMoves)
      }
    }
  }

  const assessment = assessChSqFromMoves(moves)
  const code = CHSQ_CODE

  const spanStart = moves[0].time.startSec
  const spanEnd = Math.max(
    ...moves.map((m) => m.time.startSec + movementChildDurationSec(m)),
  )
  const durationSec = Math.max(1.2, Math.round((spanEnd - spanStart) * 10) / 10)
  const moveIdSet = new Set(moves.map((m) => m.id))

  updateProgram((d) => {
    const bv = elementValue(code, d) ?? undefined
    let events = [...d.events]

    if (containerId) {
      events = events.map((e) => {
        if (e.id !== containerId || !e.element) return e
        return {
          ...e,
          kind: 'element' as const,
          label: code,
          time: { ...e.time, startSec: spanStart, durationSec },
          entry: moves[0].entry ?? e.entry,
          exit: moves[moves.length - 1].exit ?? moves[moves.length - 1].entry ?? e.exit,
          element: {
            ...e.element,
            code,
            type: 'choreo_sequence' as const,
            plannedBaseValue: bv,
            plannedGOE: e.element.plannedGOE ?? DEFAULT_PLANNED_GOE,
          },
        }
      })
    } else {
      containerId = nextEventId(events)
      const container: ProgramEvent = {
        id: containerId,
        kind: 'element',
        label: code,
        time: { startSec: spanStart, durationSec },
        entry: moves[0].entry,
        exit: moves[moves.length - 1].exit ?? moves[moves.length - 1].entry,
        element: {
          code,
          type: 'choreo_sequence',
          plannedBaseValue: bv,
          plannedGOE: DEFAULT_PLANNED_GOE,
        },
      }
      events.push(container)
    }

    events = events.map((e) => {
      if (e.choreoSequenceRef === containerId && !moveIdSet.has(e.id)) {
        const { choreoSequenceRef: _drop, ...rest } = e
        return rest
      }
      if (moveIdSet.has(e.id)) {
        return { ...e, choreoSequenceRef: containerId! }
      }
      return e
    })

    return {
      ...d,
      events: events.sort((a, b) => a.time.startSec - b.time.startSec),
    }
  })

  if (containerId) {
    selectedId.set(containerId)
    clearMovementSelection()
    if (!options?.silent) {
      const warn = assessment.warnings[0]
      const distinct = assessment.distinctMovements
      flashPlacementNotice(
        warn
          ? `Compiled ${code} (${moves.length} moves, ${distinct} distinct) — ${warn}`
          : `Compiled ${code} from ${moves.length} moves (${distinct} distinct)`,
      )
    }
    syncProgramIceCoverage()
  }
  return containerId
}

/** Link new choreo moves into an existing compiled ChSq container. */
export function addChoreoMovesToSequence(containerId: string, moveEventIds: string[]): boolean {
  const doc = get(program)
  if (!doc || !moveEventIds.length) return false

  const container = doc.events.find((e) => e.id === containerId)
  if (!container || !isCompiledChoreoSequence(container, doc.events)) return false

  const eligible = moveEventIds.filter((id) => {
    const e = doc.events.find((ev) => ev.id === id)
    return e && isUnlinkedCompileableChoreo(e)
  })
  if (!eligible.length) return false

  const existing = childChoreoMovesForSequence(doc.events, containerId)
  const merged = [...new Set([...existing.map((m) => m.id), ...eligible])]
  if (merged.length < 2) return false

  const result = compileChoreoSequence(merged, { containerId, silent: true })
  if (result) {
    flashPlacementNotice(
      `Added ${eligible.length} move${eligible.length > 1 ? 's' : ''} to ${CHSQ_CODE}`,
    )
  }
  return Boolean(result)
}

/** Force re-sync of all choreo_sequence containers (usually automatic on edit). */
export function refreshChoreoSequenceContainer(_sequenceId?: string) {
  updateProgram((doc) => doc)
}

/** Force re-sync of all step_sequence containers (usually automatic on edit). */
export function refreshStepSequenceContainer(_sequenceId?: string) {
  updateProgram((doc) => doc)
}
