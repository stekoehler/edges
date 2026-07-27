/** Docked studio layout — ratio-based splits + minimize state (persisted). */

import { PANE_MIN_H, PANE_MIN_W, type PaneId, type PaneRect } from './layout'
import {
  clearDockLayoutStorage,
  DOCK_LAYOUT_STORAGE_KEY,
  readDockLayoutRaw,
  writeDockLayoutRaw,
} from '../preferences/layoutPrefs'

export const PANE_HEADER_H = 34
/** Narrow vertical strip for minimized Context / Protocol (rotated header). */
export const PANE_MINIMIZED_SIDE_W = 34
/** @deprecated alias — side columns use vertical strip width */
export const PANE_MINIMIZED_COL_W = PANE_MINIMIZED_SIDE_W
export const DOCK_MIN_STUDIO_W = 960
export const DOCK_SPLITTER_HIT = 6
export const DOCK_COL_RATIO_MAX = 0.5

const STORAGE_KEY = DOCK_LAYOUT_STORAGE_KEY

const DEFAULT_MINIMIZED: Record<PaneId, boolean> = {
  athlete: false,
  builder: false,
  protocol: false,
  timeline: false,
}

/** Reference viewport for first-open dock targets (matches dock-layout-test). */
export const DOCK_LAYOUT_REFERENCE = { w: 1200, h: 800 }

/** Pixel targets at {@link DOCK_LAYOUT_REFERENCE} — scale proportionally on first open. */
const DOCK_TARGET_PX_AT_REFERENCE = {
  left: 254,
  right: 230,
  builder: 219,
  timeline: 211,
} as const

function scaleDockPx(
  refPx: number,
  refDim: number,
  dim: number,
  min: number,
  max: number,
): number {
  if (refDim <= 0 || dim <= 0) return min
  return Math.min(max, Math.max(min, Math.round(refPx * (dim / refDim))))
}

/** Pixel pane tracks for a studio viewport (first-open / reset geometry). */
export function dockTargetsForViewport(studioW: number, studioH: number) {
  const { w: refW, h: refH } = DOCK_LAYOUT_REFERENCE
  const timelinePx = scaleDockPx(
    DOCK_TARGET_PX_AT_REFERENCE.timeline,
    refH,
    studioH,
    PANE_MIN_H,
    studioH * 0.75,
  )
  const mainH = Math.max(PANE_MIN_H * 2, studioH - timelinePx)
  const refMainH = refH - DOCK_TARGET_PX_AT_REFERENCE.timeline
  return {
    leftPx: scaleDockPx(
      DOCK_TARGET_PX_AT_REFERENCE.left,
      refW,
      studioW,
      PANE_MIN_W,
      studioW * DOCK_COL_RATIO_MAX,
    ),
    rightPx: scaleDockPx(
      DOCK_TARGET_PX_AT_REFERENCE.right,
      refW,
      studioW,
      PANE_MIN_W,
      studioW * DOCK_COL_RATIO_MAX,
    ),
    builderPx: scaleDockPx(
      DOCK_TARGET_PX_AT_REFERENCE.builder,
      refMainH,
      mainH,
      PANE_MIN_H,
      mainH - PANE_MIN_H,
    ),
    timelinePx,
    mainH,
  }
}

/** Ratio splits derived from scaled pixel targets — used when dock.v1 is absent. */
export function dockRatiosForViewport(studioW: number, studioH: number) {
  const { leftPx, rightPx, builderPx, timelinePx, mainH } = dockTargetsForViewport(
    studioW,
    studioH,
  )
  return {
    leftRatio: clampRatio(leftPx / studioW),
    rightRatio: clampRatio(rightPx / studioW),
    builderRatio: clampRatio(builderPx / mainH, 0.85),
    timelineRatio: clampRatio(timelinePx / studioH, 0.75),
  }
}

/** Ratios at the reference viewport (tests + headless fallbacks). */
export const DEFAULT_DOCK_RATIOS = dockRatiosForViewport(
  DOCK_LAYOUT_REFERENCE.w,
  DOCK_LAYOUT_REFERENCE.h,
)

export interface DockLayoutState {
  leftRatio: number
  rightRatio: number
  builderRatio: number
  timelineRatio: number
  minimized: Record<PaneId, boolean>
  /** Expanded rects stashed when a floating pane collapses to the left rail. */
  floatRects?: Partial<Record<PaneId, PaneRect>>
  /** @deprecated expanded heights only — use floatRects for floating rail. */
  floatHeights?: Partial<Record<PaneId, number>>
}

export type DockSplitId = 'left' | 'right' | 'builder' | 'timeline'

export interface DockGridResolved {
  leftPx: number
  rightPx: number
  builderPx: number
  timelinePx: number
  mainH: number
  cssVars: Record<string, string>
}

function clampRatio(ratio: number, max = DOCK_COL_RATIO_MAX): number {
  return Math.min(max, Math.max(0.05, ratio))
}

export function defaultDockLayout(
  studioW = DOCK_LAYOUT_REFERENCE.w,
  studioH = DOCK_LAYOUT_REFERENCE.h,
): DockLayoutState {
  return {
    ...dockRatiosForViewport(studioW, studioH),
    minimized: { ...DEFAULT_MINIMIZED },
  }
}

export function loadDockLayout(studioW?: number, studioH?: number): DockLayoutState {
  const w = studioW && studioW > 0 ? studioW : DOCK_LAYOUT_REFERENCE.w
  const h = studioH && studioH > 0 ? studioH : DOCK_LAYOUT_REFERENCE.h
  try {
    const raw = readDockLayoutRaw()
    if (!raw) return defaultDockLayout(w, h)
    const parsed = JSON.parse(raw) as Partial<DockLayoutState>
    return {
      ...defaultDockLayout(w, h),
      ...parsed,
      minimized: { ...DEFAULT_MINIMIZED, ...parsed.minimized },
    }
  } catch {
    return defaultDockLayout(w, h)
  }
}

export function saveDockLayout(state: DockLayoutState) {
  writeDockLayoutRaw(JSON.stringify(state))
}

export { clearDockLayoutStorage }

/** Resolve pixel tracks + CSS custom properties for the docked grid. */
export function resolveDockGrid(
  state: DockLayoutState,
  studioW: number,
  studioH: number,
): DockGridResolved {
  const timelinePx = state.minimized.timeline
    ? PANE_HEADER_H
    : Math.max(PANE_MIN_H, Math.round(state.timelineRatio * studioH))

  const mainH = Math.max(PANE_MIN_H * 2, studioH - timelinePx)

  const leftPx = state.minimized.athlete
    ? PANE_MINIMIZED_SIDE_W
    : Math.max(
        PANE_MIN_W,
        Math.min(Math.round(state.leftRatio * studioW), Math.round(studioW * DOCK_COL_RATIO_MAX)),
      )

  const rightPx = state.minimized.protocol
    ? PANE_MINIMIZED_SIDE_W
    : Math.max(
        PANE_MIN_W,
        Math.min(Math.round(state.rightRatio * studioW), Math.round(studioW * DOCK_COL_RATIO_MAX)),
      )

  const maxBuilder = Math.max(PANE_MIN_H, mainH - PANE_MIN_H)
  const builderPx = state.minimized.builder
    ? PANE_HEADER_H
    : Math.max(PANE_MIN_H, Math.min(Math.round(state.builderRatio * mainH), maxBuilder))

  const cssVars: Record<string, string> = {
    '--dock-left': `${leftPx}px`,
    '--dock-right': `${rightPx}px`,
    '--dock-builder': `${builderPx}px`,
    '--dock-timeline': `${timelinePx}px`,
  }

  return { leftPx, rightPx, builderPx, timelinePx, mainH, cssVars }
}

export function dockGridStyle(state: DockLayoutState, studioW: number, studioH: number): string {
  const { cssVars } = resolveDockGrid(state, studioW, studioH)
  return Object.entries(cssVars)
    .map(([k, v]) => `${k}:${v}`)
    .join(';')
}

export function toggleMinimized(state: DockLayoutState, id: PaneId): DockLayoutState {
  return {
    ...state,
    minimized: { ...state.minimized, [id]: !state.minimized[id] },
  }
}

/** Toggle minimize for a floating pane (legacy — prefer floatPaneRail helpers in App). */
export function toggleFloatingMinimize(
  state: DockLayoutState,
  id: PaneId,
  currentH: number,
): { state: DockLayoutState; height: number } {
  if (state.minimized[id]) {
    const height = state.floatRects?.[id]?.h ?? state.floatHeights?.[id] ?? PANE_MIN_H
    return { state: toggleMinimized(state, id), height }
  }
  return {
    state: {
      ...toggleMinimized(state, id),
      floatHeights: { ...(state.floatHeights ?? {}), [id]: currentH },
    },
    height: PANE_HEADER_H,
  }
}

/** Update a split ratio from pointer drag (delta in px along splitter axis). */
export function applySplitDrag(
  state: DockLayoutState,
  split: DockSplitId,
  deltaPx: number,
  studioW: number,
  studioH: number,
): DockLayoutState {
  const grid = resolveDockGrid(state, studioW, studioH)

  switch (split) {
    case 'left': {
      if (state.minimized.athlete) return state
      const next = grid.leftPx + deltaPx
      return { ...state, leftRatio: clampRatio(next / studioW) }
    }
    case 'right': {
      if (state.minimized.protocol) return state
      // Splitter sits on the left edge of Protocol — drag right shrinks the column.
      const next = grid.rightPx - deltaPx
      return { ...state, rightRatio: clampRatio(next / studioW) }
    }
    case 'builder': {
      if (state.minimized.builder) return state
      const next = grid.builderPx + deltaPx
      return { ...state, builderRatio: clampRatio(next / grid.mainH, 0.85) }
    }
    case 'timeline': {
      if (state.minimized.timeline) return state
      const next = grid.timelinePx - deltaPx
      return { ...state, timelineRatio: clampRatio(next / studioH, 0.75) }
    }
    default:
      return state
  }
}

/** Floating v5 layout is only written while panes are in floating mode. */
export function shouldPersistFloatingLayout(mode: 'docked' | 'floating'): boolean {
  return mode === 'floating'
}

export function splitterHidden(state: DockLayoutState, split: DockSplitId): boolean {
  switch (split) {
    case 'left':
      return state.minimized.athlete
    case 'right':
      return state.minimized.protocol
    case 'builder':
      return state.minimized.builder
    case 'timeline':
      return state.minimized.timeline
    default:
      return true
  }
}
