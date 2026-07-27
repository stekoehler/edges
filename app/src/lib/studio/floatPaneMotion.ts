/** Floating pane minimize/expand — shrink-to-rail motion targets. */

import type { PaneId, PaneLayout, PaneRect } from './layout'
import type { DockLayoutState } from './dockLayout'
import {
  FLOAT_RAIL_PANE_ORDER,
  floatRailRect,
  floatingExpandedPaneRect,
  minimizedPaneRailOrder,
} from './floatPaneRail'

export type FloatPaneMotionPhase = 'collapsing' | 'expanding'

export const FLOAT_MOTION_MIN_MS = 380
export const FLOAT_MOTION_MAX_MS = 680
export const FLOAT_MOTION_MIN_FADE_MS = 300
export const FLOAT_MOTION_MAX_FADE_MS = 460
/** Horizontal travel at or below this keeps minimum duration (left-edge panes). */
export const FLOAT_MOTION_REF_TRAVEL_PX = 200
export const FLOAT_MOTION_MS_PER_PX = 0.55
export const FLOAT_MOTION_FADE_MS_PER_PX = 0.38

export interface FloatPaneMotion {
  id: PaneId
  phase: FloatPaneMotionPhase
  to: PaneRect
  durationMs: number
  fadeMs: number
}

function rectCenterX(rect: PaneRect): number {
  return rect.x + rect.w / 2
}

/** Horizontal center-to-center distance — primary axis for shrink-to-rail. */
export function horizontalTravelPx(from: PaneRect, to: PaneRect): number {
  return Math.abs(rectCenterX(from) - rectCenterX(to))
}

function clampMs(value: number, min: number, max: number): number {
  return Math.round(Math.min(max, Math.max(min, value)))
}

/** Stretch duration for far-edge panes; left-edge panes stay at the minimum. */
export function floatPaneMotionTiming(
  from: PaneRect,
  to: PaneRect,
): { durationMs: number; fadeMs: number } {
  const extra = Math.max(0, horizontalTravelPx(from, to) - FLOAT_MOTION_REF_TRAVEL_PX)
  return {
    durationMs: clampMs(
      FLOAT_MOTION_MIN_MS + extra * FLOAT_MOTION_MS_PER_PX,
      FLOAT_MOTION_MIN_MS,
      FLOAT_MOTION_MAX_MS,
    ),
    fadeMs: clampMs(
      FLOAT_MOTION_MIN_FADE_MS + extra * FLOAT_MOTION_FADE_MS_PER_PX,
      FLOAT_MOTION_MIN_FADE_MS,
      FLOAT_MOTION_MAX_FADE_MS,
    ),
  }
}

/** Rail slot index if `id` were collapsed given current minimized set. */
export function railSlotAfterCollapse(state: DockLayoutState, id: PaneId): number {
  const order = FLOAT_RAIL_PANE_ORDER.filter((pid) => state.minimized[pid] || pid === id)
  return order.indexOf(id)
}

export function collapseMotionTarget(state: DockLayoutState, id: PaneId): PaneRect {
  return floatRailRect(railSlotAfterCollapse(state, id))
}

export function collapseMotionFrom(
  panes: PaneLayout,
  state: DockLayoutState,
  id: PaneId,
  layoutMode: 'floating' | 'docked',
): PaneRect {
  return floatingExpandedPaneRect(panes[id], id, state, layoutMode)
}

export function expandMotionFrom(state: DockLayoutState, id: PaneId): PaneRect {
  const order = minimizedPaneRailOrder(state)
  const slot = order.indexOf(id)
  return floatRailRect(slot >= 0 ? slot : 0)
}

export function expandMotionTarget(
  state: DockLayoutState,
  id: PaneId,
  saved: PaneRect,
  layoutMode: 'floating' | 'docked',
): PaneRect {
  const nextState: DockLayoutState = {
    ...state,
    minimized: { ...state.minimized, [id]: false },
  }
  return floatingExpandedPaneRect(saved, id, nextState, layoutMode)
}

export function prefersReducedPaneMotion(): boolean {
  return (
    typeof matchMedia !== 'undefined' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
