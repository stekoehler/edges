/** Timeline horizontal zoom + pan (GarageBand-style: zoom anchors on playhead). */

import { get, writable } from 'svelte/store'

export const TIMELINE_ZOOM_MIN = 0.25
export const TIMELINE_ZOOM_MAX = 32
/** Multiplicative step for timeline zoom − / + buttons (matches wheel factor). */
export const TIMELINE_ZOOM_STEP_FACTOR = 1.2

export const timelineZoom = writable(1)
export const timelineViewStart = writable(0)

export function visibleDuration(durationSec: number, zoom: number): number {
  if (durationSec <= 0) return 0
  return durationSec / clampZoom(zoom)
}

export function clampZoom(zoom: number): number {
  return Math.min(TIMELINE_ZOOM_MAX, Math.max(TIMELINE_ZOOM_MIN, zoom))
}

export function clampViewStart(viewStartSec: number, durationSec: number, zoom: number): number {
  if (durationSec <= 0 || zoom <= TIMELINE_ZOOM_MIN) return 0
  const vis = visibleDuration(durationSec, zoom)
  return Math.max(0, Math.min(Math.max(0, durationSec - vis), viewStartSec))
}

export function contentWidthPx(viewportWidth: number, zoom: number): number {
  return Math.max(1, viewportWidth * clampZoom(zoom))
}

export function contentOffsetPx(viewStartSec: number, durationSec: number, viewportWidth: number, zoom: number): number {
  if (durationSec <= 0) return 0
  return (viewStartSec / durationSec) * contentWidthPx(viewportWidth, zoom)
}

export function secToContentPx(sec: number, durationSec: number, viewportWidth: number, zoom: number): number {
  if (durationSec <= 0) return 0
  return (sec / durationSec) * contentWidthPx(viewportWidth, zoom)
}

export function clientXToSec(
  clientX: number,
  laneViewportEl: HTMLElement,
  durationSec: number,
  viewStartSec: number,
  zoom: number,
): number {
  const rect = laneViewportEl.getBoundingClientRect()
  const viewportWidth = rect.width
  const contentW = contentWidthPx(viewportWidth, zoom)
  const offset = contentOffsetPx(viewStartSec, durationSec, viewportWidth, zoom)
  const contentX = clientX - rect.left + offset
  const sec = (contentX / contentW) * durationSec
  return Math.round(Math.max(0, Math.min(durationSec, sec)) * 10) / 10
}

/** Zoom in/out keeping playhead at the same fraction across the visible window. */
export function zoomTimelineAtPlayhead(
  factor: number,
  playheadSec: number,
  durationSec: number,
): void {
  if (durationSec <= 0) return
  const zoom = get(timelineZoom)
  const viewStart = get(timelineViewStart)
  const nextZoom = clampZoom(zoom * factor)

  if (nextZoom <= TIMELINE_ZOOM_MIN + 1e-6) {
    timelineZoom.set(TIMELINE_ZOOM_MIN)
    timelineViewStart.set(0)
    return
  }

  const oldVis = visibleDuration(durationSec, zoom)
  const anchorFrac = oldVis > 0 ? (playheadSec - viewStart) / oldVis : 0.5
  const newVis = visibleDuration(durationSec, nextZoom)
  const newStart = clampViewStart(playheadSec - anchorFrac * newVis, durationSec, nextZoom)
  timelineZoom.set(nextZoom)
  timelineViewStart.set(newStart)
}

export function setTimelineZoomLevel(level: number, playheadSec: number, durationSec: number): void {
  const target = clampZoom(level)
  if (Math.abs(target - 1) < 1e-6) {
    timelineZoom.set(1)
    timelineViewStart.set(0)
    return
  }
  const current = get(timelineZoom)
  if (current <= 0) return
  zoomTimelineAtPlayhead(target / current, playheadSec, durationSec)
}

export function stepTimelineZoomIn(zoom: number): number {
  return clampZoom(zoom * TIMELINE_ZOOM_STEP_FACTOR)
}

export function stepTimelineZoomOut(zoom: number): number {
  return clampZoom(zoom / TIMELINE_ZOOM_STEP_FACTOR)
}

/** Display zoom multiplier in the stepper readout (e.g. `1×`, `2.4×`). */
export function formatZoomLevel(zoom: number): string {
  const z = clampZoom(zoom)
  if (z < 1) {
    const s = z.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
    return `${s}×`
  }
  if (z < 10) return `${Number(z.toFixed(1))}×`
  return `${Math.round(z)}×`
}

/** Parse manual zoom entry — accepts `4.7`, `4.7×`, clamps to bounds; no step snap. */
export function parseZoomLevel(text: string): number | null {
  const trimmed = text.trim().replace(/×$/i, '').trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  if (!Number.isFinite(n)) return null
  return clampZoom(n)
}

export function panTimeline(deltaSec: number, durationSec: number): void {
  const zoom = get(timelineZoom)
  const viewStart = get(timelineViewStart)
  timelineViewStart.set(clampViewStart(viewStart + deltaSec, durationSec, zoom))
}

/** Reset to full program in view (1×, start at 0). */
export function resetTimelineView(): void {
  timelineZoom.set(1)
  timelineViewStart.set(0)
}

export interface RulerTickSteps {
  major: number
  minor: number
  micro: number
}

/** Hierarchical time ruler — contextual grain by visible window. */
export interface RulerTickPlan {
  /** Labeled major grid (e.g. 10 s). */
  majorSec: number
  /** Labeled sub-major grid (e.g. 5 s); 0 = off. */
  subMajorSec: number
  /** Faint unlabeled second ticks; 0 = off. */
  secondSec: number
  /** Half-second ticks (0.5); 0 = off. */
  halfSec: number
  /** Sub-second faint ticks (0.1 or 0.05); 0 = off. */
  fineSec: number
  /** Label every second tick (zoomed-in mode). */
  labelSeconds: boolean
}

function emptyPlan(overrides: Partial<RulerTickPlan> = {}): RulerTickPlan {
  return {
    majorSec: 10,
    subMajorSec: 5,
    secondSec: 1,
    halfSec: 0,
    fineSec: 0,
    labelSeconds: false,
    ...overrides,
  }
}

function pxPerSec(visibleSec: number, viewportWidthPx: number): number {
  return visibleSec > 0 ? viewportWidthPx / visibleSec : 5
}

/**
 * Contextual ruler hierarchy:
 * - Full timeline: 10 s + 5 s labels, faint 1 s ticks
 * - Zoomed in: 1 s labels + optional 0.5 s ticks
 * - Very high zoom: tier A = 1 s (labeled), tier B = 0.5 s, tier C = 0.1 / 0.05 s
 */
export function rulerTickPlan(visibleSec: number, viewportWidthPx = 800): RulerTickPlan {
  const px = pxPerSec(visibleSec, viewportWidthPx)

  if (visibleSec <= 8 || px >= 100) {
    return emptyPlan({
      majorSec: 1,
      subMajorSec: 0,
      secondSec: 1,
      halfSec: 0.5,
      fineSec: px >= 200 ? 0.05 : px >= 130 ? 0.1 : 0,
      labelSeconds: true,
    })
  }
  if (visibleSec <= 12 || px >= 48) {
    return emptyPlan({
      majorSec: 5,
      subMajorSec: 0,
      secondSec: 1,
      halfSec: px >= 72 ? 0.5 : 0,
      fineSec: px >= 95 ? 0.1 : 0,
      labelSeconds: true,
    })
  }
  if (visibleSec <= 30 || px >= 30) {
    return emptyPlan({
      majorSec: 10,
      subMajorSec: 5,
      secondSec: 1,
      halfSec: px >= 58 ? 0.5 : 0,
      labelSeconds: true,
    })
  }
  if (visibleSec <= 90 || px >= 20) {
    return emptyPlan({ majorSec: 10, subMajorSec: 5, secondSec: 1 })
  }
  if (visibleSec <= 240) {
    return emptyPlan({ majorSec: 10, subMajorSec: 5, secondSec: 1 })
  }
  if (visibleSec <= 480) {
    return emptyPlan({ majorSec: 30, subMajorSec: 10, secondSec: 0 })
  }
  return emptyPlan({ majorSec: 60, subMajorSec: 30, secondSec: 0 })
}

/** @deprecated Prefer rulerTickPlan — kept for callers expecting major/minor/micro. */
export function rulerTickSteps(visibleSec: number, viewportWidthPx = 800): RulerTickSteps {
  const p = rulerTickPlan(visibleSec, viewportWidthPx)
  return {
    major: p.majorSec,
    minor: p.subMajorSec || p.secondSec,
    micro: p.fineSec || p.halfSec,
  }
}

export function isOnTickGrid(sec: number, stepSec: number): boolean {
  if (stepSec <= 0) return false
  const mod = sec % stepSec
  return mod < 1e-4 || stepSec - mod < 1e-4
}

/** Ticks on `stepSec` not falling on any coarser grid in `excludeSteps`. */
export function ticksOnStep(
  startSec: number,
  endSec: number,
  stepSec: number,
  excludeSteps: number[] = [],
): number[] {
  return ticksInRange(startSec, endSec, stepSec).filter((t) =>
    excludeSteps.every((coarse) => !isOnTickGrid(t, coarse)),
  )
}

export function ticksInRange(startSec: number, endSec: number, step: number): number[] {
  if (step <= 0 || endSec <= startSec) return []
  const first = Math.ceil(startSec / step) * step
  const factor = step < 0.15 ? 1000 : 100
  const out: number[] = []
  for (let t = first; t <= endSec + 1e-6; t += step) {
    out.push(Math.round(t * factor) / factor)
  }
  return out
}
