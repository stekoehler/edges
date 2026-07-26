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

const CLIP_HORIZONTAL_PAD_PX = 10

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
  if (trackId === 'theatrical') return 'theatrical'
  if (trackId === 'expression' && clip.kind !== 'annotation') return 'theatrical'
  return 'movement'
}

/** True when the clip is wide enough to show the full label without truncation. */
export function clipLabelFits(
  label: string,
  clipWidthPx: number,
  kind: TimelineClipLabelKind,
): boolean {
  const text = label.trim()
  if (!text || clipWidthPx <= 0) return false
  return clipWidthPx >= text.length * CHAR_WIDTH_PX[kind] + CLIP_HORIZONTAL_PAD_PX
}

/** Full label or empty string — never a partial fragment. */
export function visibleClipLabel(
  label: string,
  clipWidthPx: number,
  kind: TimelineClipLabelKind,
): string {
  return clipLabelFits(label, clipWidthPx, kind) ? label.trim() : ''
}
