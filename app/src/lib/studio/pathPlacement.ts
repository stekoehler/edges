/** Path helpers gated by coach path-authoring preferences. */

import { get } from 'svelte/store'

import { autoConnectPathLeg, repairPathLegs } from './pathDraw'
import { studioConfig } from './studioConfig'
import type { ProgramEvent } from '../types'

export function applyAutoPathAfterPlacement(newEventId: string, events: ProgramEvent[]): ProgramEvent[] {
  if (!get(studioConfig).autoPathOnPlacement) return events
  return autoConnectPathLeg(newEventId, events)
}

export function repairPathLegsForProgram(events: ProgramEvent[]): ProgramEvent[] {
  return repairPathLegs(events, {
    harvestInferredLegs: get(studioConfig).placeAtDanglingPathTip,
  })
}
