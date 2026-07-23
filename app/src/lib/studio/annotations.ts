/** Coach-to-coach annotations — timeline clips + rink pins. */

import { eventEndSec } from './chapters'
import type { Annotation, ProgramEvent } from '../types'

/** Default schema role — not surfaced in Studio UI yet. */
export const DEFAULT_ANNOTATION_ROLE = 'coach_cue'

export const ANNOTATION_MIN_DURATION_SEC = 1
export const ANNOTATION_DEFAULT_SPAN_SEC = 3

export function defaultAnnotationEnd(
  startSec: number,
  durationSec: number,
  spanSec = ANNOTATION_DEFAULT_SPAN_SEC,
): number {
  return Math.min(durationSec, startSec + Math.max(ANNOTATION_MIN_DURATION_SEC, spanSec))
}

/** Pre-anchor schema: flat `atSec` / `text` on the annotation object. */
type LegacyAnnotationFields = { atSec?: number; text?: string; pos?: { x: number; y: number } }

function legacyBody(ann: Annotation): string {
  const legacy = ann as Annotation & LegacyAnnotationFields
  return ann.body?.trim() || legacy.text?.trim() || ''
}

function eventSpanSec(event: ProgramEvent): number {
  return eventEndSec(event) - event.time.startSec
}

export function annotationClipLabel(ann: Annotation): string {
  const body = legacyBody(ann)
  if (!body) return 'Note'
  const snippet = body.split(/\s+/).slice(0, 3).join(' ')
  return snippet.length > 14 ? `${snippet.slice(0, 13)}…` : snippet
}

export function annotationAtSec(
  ann: Annotation,
  events: ProgramEvent[],
  phrases?: { id: string; startSec: number }[],
): number {
  const legacy = ann as Annotation & LegacyAnnotationFields
  const anchor = ann.anchor
  if (anchor?.atSec != null && Number.isFinite(anchor.atSec)) return anchor.atSec
  if (legacy.atSec != null && Number.isFinite(legacy.atSec)) return legacy.atSec
  if (anchor?.eventId) {
    const ev = events.find((e) => e.id === anchor.eventId)
    if (ev) return ev.time.startSec
  }
  if (anchor?.phraseId && phrases?.length) {
    const phrase = phrases.find((p) => p.id === anchor.phraseId)
    if (phrase) return phrase.startSec
  }
  return 0
}

/** Note span — min 1s; explicit override, else linked element span, else 1s. */
export function annotationDurationSec(ann: Annotation, events: ProgramEvent[]): number {
  const explicit = ann.anchor?.durationSec
  if (explicit != null && Number.isFinite(explicit)) {
    return Math.max(ANNOTATION_MIN_DURATION_SEC, explicit)
  }
  if (ann.anchor?.eventId) {
    const ev = events.find((e) => e.id === ann.anchor!.eventId)
    if (ev) return Math.max(ANNOTATION_MIN_DURATION_SEC, eventSpanSec(ev))
  }
  return ANNOTATION_MIN_DURATION_SEC
}

export function annotationEndSec(
  ann: Annotation,
  events: ProgramEvent[],
  phrases?: { id: string; startSec: number }[],
): number {
  return annotationAtSec(ann, events, phrases) + annotationDurationSec(ann, events)
}

/** Rink pin position when anchored to ice or a linked event. */
export function annotationPosition(
  ann: Annotation,
  events: ProgramEvent[],
): { x: number; y: number } | undefined {
  if (anchorPos(ann)) return anchorPos(ann)
  const legacy = ann as Annotation & LegacyAnnotationFields
  if (legacy.pos && Number.isFinite(legacy.pos.x) && Number.isFinite(legacy.pos.y)) {
    return legacy.pos
  }
  if (!ann.anchor?.eventId) return undefined
  const ev = events.find((e) => e.id === ann.anchor!.eventId)
  return ev?.exit?.pos ?? ev?.entry?.pos
}

function anchorPos(ann: Annotation): { x: number; y: number } | undefined {
  const pos = ann.anchor?.pos
  if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)) return pos
  return undefined
}

export function nextAnnotationId(annotations: Annotation[]): string {
  const used = new Set(annotations.map((a) => a.id))
  let n = annotations.length + 1
  while (used.has(`a${n}`)) n++
  return `a${n}`
}

export interface AnnotationMarkerClip {
  id: string
  start: number
  dur: number
  label: string
  bodyPreview: string
  isEmpty: boolean
  kind: 'annotation'
}

/** Timeline note clips — span from annotation duration. */
export function buildAnnotationMarkers(
  annotations: Annotation[],
  events: ProgramEvent[],
  phrases?: { id: string; startSec: number }[],
): AnnotationMarkerClip[] {
  return annotations
    .map((a) => {
      const body = legacyBody(a)
      return {
        id: a.id,
        start: annotationAtSec(a, events, phrases),
        dur: annotationDurationSec(a, events),
        label: annotationClipLabel(a),
        bodyPreview: body || 'Empty note',
        isEmpty: !body,
        kind: 'annotation' as const,
      }
    })
    .sort((a, b) => a.start - b.start || a.id.localeCompare(b.id))
}
