/** Studio pane layout — persisted per browser. */

import {
  clearPaneLayoutStorage as clearPaneLayoutPrefs,
  PANE_LAYOUT_STORAGE_KEY,
  readPaneLayoutRaw,
  writePaneLayoutRaw,
} from '../preferences/layoutPrefs'

export type PaneId = 'timeline' | 'protocol' | 'athlete' | 'builder'

export interface PaneRect {
  x: number
  y: number
  w: number
  h: number
}

export type PaneLayout = Record<PaneId, PaneRect>

const STORAGE_KEY = PANE_LAYOUT_STORAGE_KEY

export const PANE_SNAP_THRESHOLD_PX = 12
export const PANE_EDGE_MARGIN_PX = 16
export const PANE_MIN_W = 200
export const PANE_MIN_H = 120
export const PANE_Z_BASE = 18

export const DEFAULT_PANE_STACK: PaneId[] = ['builder', 'athlete', 'timeline', 'protocol']

export interface SnapGuide {
  axis: 'x' | 'y'
  /** Pixel position of the guide line in the studio container. */
  value: number
}

const DEFAULT: PaneLayout = {
  athlete: { x: 16, y: 72, w: 280, h: 460 },
  // y is bottom-anchored (see resolveAnchors) — must clear the timeline's own top edge
  // (viewH - 233 below) or the two overlap on every fresh open. -260 leaves a real gap
  // (measured live, not just derived — a banner/chrome offset made the exact arithmetic
  // unreliable, so this errs generous rather than chasing the last few px on paper).
  // h matches PANE_MIN_H exactly — anything smaller gets silently grown back down by
  // clampPane (below), re-introducing the same overlap from the other direction.
  builder: { x: 312, y: -260, w: 640, h: PANE_MIN_H },
  timeline: { x: 16, y: -1, w: -32, h: 232 },
  protocol: { x: -1, y: 64, w: 360, h: 480 },
}

export function loadPaneLayout(viewW: number, viewH: number): PaneLayout {
  try {
    const raw = readPaneLayoutRaw()
    if (raw) return resolveAnchors(JSON.parse(raw) as PaneLayout, viewW, viewH)
  } catch {
    /* ignore */
  }
  return resolveAnchors(structuredClone(DEFAULT), viewW, viewH)
}

export function savePaneLayout(layout: PaneLayout) {
  writePaneLayoutRaw(JSON.stringify(layout))
}

export function clearPaneLayoutStorage(): void {
  clearPaneLayoutPrefs()
}

function resolveAnchors(layout: PaneLayout, viewW: number, viewH: number): PaneLayout {
  const out = { ...DEFAULT, ...layout }
  for (const id of Object.keys(out) as PaneId[]) {
    const p = { ...out[id] }
    if (p.w < 0) p.w = viewW + p.w
    if (p.h < 0) p.h = viewH + p.h
    if (p.x < 0) p.x = viewW + p.x - p.w
    if (p.y < 0) p.y = viewH + p.y - p.h
    out[id] = p
  }
  return out
}

/** Keep a pane's rect within the current viewport bounds — used both by drag/resize snap
 * and, reactively, to keep floating panes from being stranded off-screen when the studio
 * workspace itself resizes (App.svelte's ResizeObserver effect). */
export function clampPane(rect: PaneRect, viewW: number, viewH: number): PaneRect {
  const w = Math.min(Math.max(rect.w, PANE_MIN_W), viewW - PANE_EDGE_MARGIN_PX * 2)
  const h = Math.min(Math.max(rect.h, PANE_MIN_H), viewH - PANE_EDGE_MARGIN_PX * 2)
  const x = Math.max(
    PANE_EDGE_MARGIN_PX,
    Math.min(viewW - w - PANE_EDGE_MARGIN_PX, rect.x),
  )
  const y = Math.max(
    PANE_EDGE_MARGIN_PX,
    Math.min(viewH - h - PANE_EDGE_MARGIN_PX, rect.y),
  )
  return { x, y, w, h }
}

type PeerSnap = { value: number; guide: number; dist: number }

function bestPeerSnapX(rect: PaneRect, all: PaneLayout, id: PaneId, th: number): PeerSnap | null {
  let best: PeerSnap | null = null
  const left = rect.x
  const right = rect.x + rect.w
  for (const pid of Object.keys(all) as PaneId[]) {
    if (pid === id) continue
    const o = all[pid]
    const candidates: PeerSnap[] = [
      { value: o.x, guide: o.x, dist: Math.abs(left - o.x) },
      { value: o.x + o.w, guide: o.x + o.w, dist: Math.abs(left - (o.x + o.w)) },
      { value: o.x + o.w - rect.w, guide: o.x + o.w, dist: Math.abs(right - (o.x + o.w)) },
      { value: o.x - rect.w, guide: o.x, dist: Math.abs(right - o.x) },
    ]
    for (const c of candidates) {
      if (c.dist <= th && (!best || c.dist < best.dist)) best = c
    }
  }
  return best
}

function bestPeerSnapY(rect: PaneRect, all: PaneLayout, id: PaneId, th: number): PeerSnap | null {
  let best: PeerSnap | null = null
  const top = rect.y
  const bottom = rect.y + rect.h
  for (const pid of Object.keys(all) as PaneId[]) {
    if (pid === id) continue
    const o = all[pid]
    const candidates: PeerSnap[] = [
      { value: o.y, guide: o.y, dist: Math.abs(top - o.y) },
      { value: o.y + o.h, guide: o.y + o.h, dist: Math.abs(top - (o.y + o.h)) },
      { value: o.y + o.h - rect.h, guide: o.y + o.h, dist: Math.abs(bottom - (o.y + o.h)) },
      { value: o.y - rect.h, guide: o.y, dist: Math.abs(bottom - o.y) },
    ]
    for (const c of candidates) {
      if (c.dist <= th && (!best || c.dist < best.dist)) best = c
    }
  }
  return best
}

function snapMoveAxis(
  rect: PaneRect,
  all: PaneLayout,
  id: PaneId,
  viewW: number,
  viewH: number,
): { rect: PaneRect; guides: SnapGuide[] } {
  const m = PANE_EDGE_MARGIN_PX
  const th = PANE_SNAP_THRESHOLD_PX
  let { x, y, w, h } = rect
  const guides: SnapGuide[] = []

  const dLeft = Math.abs(x - m)
  const dRight = Math.abs(x + w - (viewW - m))
  if (dRight <= th && dRight <= dLeft) {
    x = viewW - w - m
    guides.push({ axis: 'x', value: viewW - m })
  } else if (dLeft <= th) {
    x = m
    guides.push({ axis: 'x', value: m })
  } else {
    const peer = bestPeerSnapX(rect, all, id, th)
    if (peer) {
      x = peer.value
      guides.push({ axis: 'x', value: peer.guide })
    }
  }

  const dTop = Math.abs(y - m)
  const dBottom = Math.abs(y + h - (viewH - m))
  if (dBottom <= th && dBottom <= dTop) {
    y = viewH - h - m
    guides.push({ axis: 'y', value: viewH - m })
  } else if (dTop <= th) {
    y = m
    guides.push({ axis: 'y', value: m })
  } else {
    const peer = bestPeerSnapY({ ...rect, x, y }, all, id, th)
    if (peer) {
      y = peer.value
      guides.push({ axis: 'y', value: peer.guide })
    }
  }

  return { rect: clampPane({ ...rect, x, y, w, h }, viewW, viewH), guides }
}

function snapResizeAxis(
  rect: PaneRect,
  all: PaneLayout,
  id: PaneId,
  viewW: number,
  viewH: number,
): { rect: PaneRect; guides: SnapGuide[] } {
  const m = PANE_EDGE_MARGIN_PX
  const th = PANE_SNAP_THRESHOLD_PX
  let { x, y, w, h } = rect
  const guides: SnapGuide[] = []

  const right = x + w
  const dRight = Math.abs(right - (viewW - m))
  if (dRight <= th) {
    w = viewW - m - x
    guides.push({ axis: 'x', value: viewW - m })
  } else {
    let best: PeerSnap | null = null
    for (const pid of Object.keys(all) as PaneId[]) {
      if (pid === id) continue
      const o = all[pid]
      const peerRight = o.x + o.w
      const dist = Math.abs(right - peerRight)
      if (dist <= th && (!best || dist < best.dist)) {
        best = { value: peerRight - x, guide: peerRight, dist }
      }
    }
    if (best) w = best.value
  }

  const bottom = y + h
  const dBottom = Math.abs(bottom - (viewH - m))
  if (dBottom <= th) {
    h = viewH - m - y
    guides.push({ axis: 'y', value: viewH - m })
  } else {
    let best: PeerSnap | null = null
    for (const pid of Object.keys(all) as PaneId[]) {
      if (pid === id) continue
      const o = all[pid]
      const peerBottom = o.y + o.h
      const dist = Math.abs(bottom - peerBottom)
      if (dist <= th && (!best || dist < best.dist)) {
        best = { value: peerBottom - y, guide: peerBottom, dist }
      }
    }
    if (best) h = best.value
  }

  return { rect: clampPane({ ...rect, x, y, w, h }, viewW, viewH), guides }
}

/** Snap pane position on drag release; viewport edges beat peer alignment. */
export function snapPaneRect(
  rect: PaneRect,
  all: PaneLayout,
  id: PaneId,
  viewW: number,
  viewH: number,
): PaneRect {
  return snapMoveAxis(rect, all, id, viewW, viewH).rect
}

/** Alignment guides while dragging. */
export function snapGuidesForPane(
  rect: PaneRect,
  all: PaneLayout,
  id: PaneId,
  viewW: number,
  viewH: number,
): SnapGuide[] {
  return snapMoveAxis(rect, all, id, viewW, viewH).guides
}

/** Snap pane size on resize release. */
export function snapPaneResize(
  rect: PaneRect,
  all: PaneLayout,
  id: PaneId,
  viewW: number,
  viewH: number,
): PaneRect {
  return snapResizeAxis(rect, all, id, viewW, viewH).rect
}

/** Alignment guides while resizing. */
export function snapGuidesForPaneResize(
  rect: PaneRect,
  all: PaneLayout,
  id: PaneId,
  viewW: number,
  viewH: number,
): SnapGuide[] {
  return snapResizeAxis(rect, all, id, viewW, viewH).guides
}

/** Bring pane to front of the floating stack. */
export function focusPaneStack(stack: PaneId[], id: PaneId): PaneId[] {
  return [...stack.filter((p) => p !== id), id]
}

export function paneZIndex(stack: PaneId[], id: PaneId): number {
  const i = stack.indexOf(id)
  return PANE_Z_BASE + (i >= 0 ? i : 0)
}
