/** Floating mode — collapse panes to a fixed left-edge icon rail. */

import type { PaneId, PaneLayout, PaneRect } from './layout'
import { PANE_EDGE_MARGIN_PX } from './layout'
import type { DockLayoutState } from './dockLayout'
import type { StudioLayoutSnapshot } from './studioLayoutContext'

export const FLOAT_RAIL_ICON_SIZE = 36
export const FLOAT_RAIL_GAP = 6
export const FLOAT_RAIL_X = PANE_EDGE_MARGIN_PX
export const FLOAT_RAIL_TOP = 12
/** Gap between rail column and context menus when the rail is active. */
export const FLOAT_RAIL_GUTTER_GAP = 8

/** Stable top-to-bottom order on the left rail. */
export const FLOAT_RAIL_PANE_ORDER: readonly PaneId[] = [
  'athlete',
  'builder',
  'timeline',
  'protocol',
] as const

export const FLOAT_PANE_RAIL_ICONS: Record<PaneId, string> = {
  athlete: 'C',
  builder: 'D',
  timeline: 'T',
  protocol: 'P',
}

export const FLOAT_PANE_RAIL_LABELS: Record<PaneId, string> = {
  athlete: 'Context',
  builder: 'Design',
  timeline: 'Timeline',
  protocol: 'Protocol',
}

export function minimizedPaneRailOrder(state: DockLayoutState): PaneId[] {
  return FLOAT_RAIL_PANE_ORDER.filter((id) => state.minimized[id])
}

export function hasFloatingRail(state: DockLayoutState): boolean {
  return minimizedPaneRailOrder(state).length > 0
}

/** Viewport `left` floor for context menus when the floating rail is active. */
export function floatRailGutterMinLeftPx(studioLeft: number): number {
  return studioLeft + FLOAT_RAIL_X + FLOAT_RAIL_ICON_SIZE + FLOAT_RAIL_GUTTER_GAP
}

export function contextMenuMinLeftPx(layout: StudioLayoutSnapshot | null): number | undefined {
  if (!layout || layout.paneLayoutMode !== 'floating') return undefined
  if (!hasFloatingRail(layout.dockState)) return undefined
  return floatRailGutterMinLeftPx(layout.studioLeft)
}

/** Studio-local `x` floor for expanded panes when the rail is active. */
export const FLOAT_RAIL_EXPANDED_MIN_X =
  FLOAT_RAIL_X + FLOAT_RAIL_ICON_SIZE + FLOAT_RAIL_GUTTER_GAP

/** Expanded floating pane position — nudge right of the icon rail when active. */
export function floatingExpandedPaneRect(
  rect: PaneRect,
  id: PaneId,
  state: DockLayoutState,
  layoutMode: 'floating' | 'docked',
): PaneRect {
  if (layoutMode !== 'floating' || state.minimized[id] || !hasFloatingRail(state)) {
    return rect
  }
  if (rect.x >= FLOAT_RAIL_EXPANDED_MIN_X) return rect
  return { ...rect, x: FLOAT_RAIL_EXPANDED_MIN_X }
}

export function clampExpandedPaneX(
  x: number,
  id: PaneId,
  state: DockLayoutState,
  layoutMode: 'floating' | 'docked',
): number {
  if (layoutMode !== 'floating' || state.minimized[id] || !hasFloatingRail(state)) {
    return x
  }
  return Math.max(x, FLOAT_RAIL_EXPANDED_MIN_X)
}

export function floatRailRect(slotIndex: number): PaneRect {
  const size = FLOAT_RAIL_ICON_SIZE
  const y = FLOAT_RAIL_TOP + slotIndex * (size + FLOAT_RAIL_GAP)
  return { x: FLOAT_RAIL_X, y, w: size, h: size }
}

/** Place every minimized floating pane on the left icon rail. */
export function applyFloatingRailLayout(
  panes: PaneLayout,
  state: DockLayoutState,
): PaneLayout {
  const out = { ...panes }
  const order = minimizedPaneRailOrder(state)
  order.forEach((id, slot) => {
    out[id] = floatRailRect(slot)
  })
  return out
}

export function collapseFloatingPaneToRail(
  panes: PaneLayout,
  state: DockLayoutState,
  id: PaneId,
): { panes: PaneLayout; state: DockLayoutState } {
  const floatRects = { ...(state.floatRects ?? {}), [id]: { ...panes[id] } }
  const nextState: DockLayoutState = {
    ...state,
    minimized: { ...state.minimized, [id]: true },
    floatRects,
  }
  let nextPanes = { ...panes }
  nextPanes = applyFloatingRailLayout(nextPanes, nextState)
  return { panes: nextPanes, state: nextState }
}

export function expandFloatingPaneFromRail(
  panes: PaneLayout,
  state: DockLayoutState,
  id: PaneId,
): { panes: PaneLayout; state: DockLayoutState } {
  const saved = state.floatRects?.[id]
  const floatRects = { ...(state.floatRects ?? {}) }
  delete floatRects[id]
  const nextState: DockLayoutState = {
    ...state,
    minimized: { ...state.minimized, [id]: false },
    floatRects: Object.keys(floatRects).length > 0 ? floatRects : undefined,
  }
  const nextPanes = {
    ...panes,
    [id]: saved ?? panes[id],
  }
  return { panes: applyFloatingRailLayout(nextPanes, nextState), state: nextState }
}

/** Backfill stashed rects and snap minimized panes onto the left icon rail. */
export function ensureFloatingRailState(
  panes: PaneLayout,
  dock: DockLayoutState,
): { panes: PaneLayout; state: DockLayoutState } {
  const floatRects = { ...(dock.floatRects ?? {}) }
  let changed = false
  for (const id of FLOAT_RAIL_PANE_ORDER) {
    if (dock.minimized[id] && !floatRects[id]) {
      floatRects[id] = { ...panes[id] }
      changed = true
    }
  }
  const state = changed ? { ...dock, floatRects } : dock
  return { panes: applyFloatingRailLayout(panes, state), state }
}
