/** Timeline horizontal zoom + pan (GarageBand-style: zoom anchors on playhead). */

import { get, writable } from 'svelte/store'

export const TIMELINE_ZOOM_MIN = 0.25
export const TIMELINE_ZOOM_MAX = 32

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
  const current = get(timelineZoom)
  if (current <= 0) return
  zoomTimelineAtPlayhead(target / current, playheadSec, durationSec)
}

export function panTimeline(deltaSec: number, durationSec: number): void {
  const zoom = get(timelineZoom)
  const viewStart = get(timelineViewStart)
  timelineViewStart.set(clampViewStart(viewStart + deltaSec, durationSec, zoom))
}

export function resetTimelineView(): void {
  timelineZoom.set(TIMELINE_ZOOM_MIN)
  timelineViewStart.set(0)
}

/** Map slider 0…1 to zoom (log scale). */
export function zoomFromSlider(t: number): number {
  const clamped = Math.max(0, Math.min(1, t))
  return TIMELINE_ZOOM_MIN * Math.pow(TIMELINE_ZOOM_MAX / TIMELINE_ZOOM_MIN, clamped)
}

export function sliderFromZoom(zoom: number): number {
  const z = clampZoom(zoom)
  return Math.log(z / TIMELINE_ZOOM_MIN) / Math.log(TIMELINE_ZOOM_MAX / TIMELINE_ZOOM_MIN)
}

export interface RulerTickSteps {
  major: number
  minor: number
  micro: number
}

/** Tick spacing from visible window length (not full program). */
export function rulerTickSteps(visibleSec: number): RulerTickSteps {
  if (visibleSec <= 8) return { major: 1, minor: 0.5, micro: 0.1 }
  if (visibleSec <= 20) return { major: 2, minor: 1, micro: 0.2 }
  if (visibleSec <= 45) return { major: 5, minor: 1, micro: 0.5 }
  if (visibleSec <= 90) return { major: 10, minor: 5, micro: 1 }
  if (visibleSec <= 180) return { major: 15, minor: 5, micro: 1 }
  return { major: 30, minor: 10, micro: 5 }
}

export function ticksInRange(startSec: number, endSec: number, step: number): number[] {
  if (step <= 0 || endSec <= startSec) return []
  const first = Math.ceil(startSec / step) * step
  const out: number[] = []
  for (let t = first; t <= endSec + 1e-6; t += step) {
    out.push(Math.round(t * 1000) / 1000)
  }
  return out
}
