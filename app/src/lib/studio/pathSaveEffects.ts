/** Side effects after path save — isolated to avoid store import cycles. */

import { get } from 'svelte/store'

import { program } from '../document/core'
import { moveEventStart } from '../document/domains/eventStore'
import { flashTimelineNotice } from '../document/domains/placementStore'
import { resolveDocumentDesignSpeedMps } from './designInputs'
import { eventLabelForRefit, planGlideRefitForSavedLeg } from './pathGlideRefit'
import { movementLaneEvents, movementTimePredecessor } from './pathDraw'
import { studioConfig } from './studioConfig'

/** Push the movement-lane tail later when its incoming path needs more glide time. */
export function tryAutoRefitMovementTail(triggerEventId?: string): void {
  if (!get(studioConfig).autoRefitPathGlide) return
  const doc = get(program)
  if (!doc) return

  const movement = movementLaneEvents(doc.events)
  const tail = movement.at(-1)
  if (!tail) return
  if (triggerEventId && triggerEventId !== tail.id) return

  const pred = movementTimePredecessor(tail.id, doc.events)
  if (!pred) return

  const speedMps = resolveDocumentDesignSpeedMps(doc)
  const plan = planGlideRefitForSavedLeg(doc.events, pred.id, pred.id, tail.id, speedMps)
  if (!plan) return

  const moved = moveEventStart(plan.targetEventId, plan.requiredStartSec, {
    silent: true,
    suppressRipple: true,
  })
  if (moved) {
    flashTimelineNotice(
      `Moved ${eventLabelForRefit(doc.events, plan.targetEventId)} to fit glide (~${plan.glideSec.toFixed(1)} s)`,
    )
  }
}

export function applyGlideRefitAfterPathSave(_pathOwnerEventId: string, toEventId: string): void {
  if (!toEventId) return
  tryAutoRefitMovementTail(toEventId)
}
