/** Timeline clip label rules — full label or nothing (no truncated ambiguous fragments). */

import { eventDisplayLabel } from '../data/expressions'
import { isCompileableTurnEvent, turnCodeFromEvent } from '../engine/stepSequence'
import type { ProgramEvent } from '../types'

export type TimelineClipLabelKind = 'element' | 'path' | 'movement' | 'theatrical' | 'annotation'

/** Approximate glyph width at timeline clip font sizes (px). */
const CHAR_WIDTH_PX: Record<TimelineClipLabelKind, number> = {
  element: 5.5,
  path: 4.2,
  movement: 5.2,
  theatrical: 5.2,
  annotation: 4.8,
}

const CLIP_HORIZONTAL_PAD_PX = 6

/** Scale-aware char width for clip label fit tests. */
export function clipLabelMetrics(uiScale = 1): {
  charWidth: Record<TimelineClipLabelKind, number>
  horizontalPad: number
} {
  return {
    charWidth: Object.fromEntries(
      Object.entries(CHAR_WIDTH_PX).map(([k, v]) => [k, v * uiScale]),
    ) as Record<TimelineClipLabelKind, number>,
    horizontalPad: CLIP_HORIZONTAL_PAD_PX * uiScale,
  }
}

/** Movement-lane event clips: element code, turn code, or display name — never a bare number. */
export function movementEventClipLabel(event: ProgramEvent): string {
  if (event.element?.code) return event.element.code
  if (isCompileableTurnEvent(event)) {
    const code = turnCodeFromEvent(event)
    if (code) return code
  }
  const display = eventDisplayLabel(event)
  if (display && display !== event.kind) return display
  return event.label?.trim() || event.kind
}

export function theatricalClipLabel(event: ProgramEvent): string {
  const display = eventDisplayLabel(event)
  if (display && display !== event.kind) return display
  return event.label?.trim() || event.kind
}

export function clipLabelKind(
  trackId: string,
  clip: { kind?: string },
): TimelineClipLabelKind {
  if (clip.kind === 'path') return 'path'
  if (clip.kind === 'annotation') return 'annotation'
  if (trackId === 'elements') return 'element'
  if (trackId === 'expression') return 'theatrical'
  if (trackId === 'notes' && clip.kind === 'annotation') return 'annotation'
  return 'movement'
}

/** True when the clip is wide enough to show the full label without truncation. */
export function clipLabelFits(
  label: string,
  clipWidthPx: number,
  kind: TimelineClipLabelKind,
  uiScale = 1,
): boolean {
  const text = label.trim()
  if (!text || clipWidthPx <= 0) return false
  const { charWidth, horizontalPad } = clipLabelMetrics(uiScale)
  return clipWidthPx >= text.length * charWidth[kind] + horizontalPad
}

/** Full label or empty string — never a partial fragment. */
export function visibleClipLabel(
  label: string,
  clipWidthPx: number,
  kind: TimelineClipLabelKind,
  uiScale = 1,
): string {
  return clipLabelFits(label, clipWidthPx, kind, uiScale) ? label.trim() : ''
}
