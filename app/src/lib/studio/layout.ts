/** Studio pane layout — persisted per browser. */

export type PaneId = 'timeline' | 'protocol' | 'athlete' | 'builder'

export interface PaneRect {
  x: number
  y: number
  w: number
  h: number
}

export type PaneLayout = Record<PaneId, PaneRect>

const STORAGE_KEY = 'edges.studio.panes.v5'

const DEFAULT: PaneLayout = {
  athlete: { x: 16, y: 72, w: 280, h: 460 },
  builder: { x: 312, y: -217, w: 640, h: 108 },
  timeline: { x: 16, y: -1, w: -32, h: 232 },
  protocol: { x: -1, y: 64, w: 360, h: 480 },
}

export function loadPaneLayout(viewW: number, viewH: number): PaneLayout {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return resolveAnchors(JSON.parse(raw) as PaneLayout, viewW, viewH)
  } catch {
    /* ignore */
  }
  return resolveAnchors(structuredClone(DEFAULT), viewW, viewH)
}

export function savePaneLayout(layout: PaneLayout) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(layout))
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
