/** Element placement on the rink — type inference + bounds. */

import type { Point, ProgramDocument, ProgramEvent } from '../types'
import { isCompiledStepSequence, seqPrefixFromCode } from '../engine/stepSequence'
import { isCompiledChoreoSequence } from '../engine/choreoSequence'
import type { RinkViewportContext } from './rinkViewport'
import { visibleRinkCenterMeters } from './rinkViewport'

export type BuilderMode = 'jump' | 'spin' | 'step' | 'theatrical' | 'choreo' | 'pose'

export interface TheatricalPlacement {
  intent: string
  focus?: string
  durationSec?: number
}

export interface PlacementPayload {
  code: string
  mode: BuilderMode
  theatrical?: TheatricalPlacement
  /** Stable id from expressions catalogue (choreo / pose / theatrical). */
  expressionId?: string
  durationSec?: number
}

const RINK_X = 30
const RINK_Y = 15

/** Top-left clipboard band — staged elements land here before rink layout. */
export const STAGING_ORIGIN: Point = { x: -25, y: 11 }
export const STAGING_STEP_X = 3.5
export const STAGING_STEP_Y = 3.5
export const STAGING_MIN_SEP = 2.4

export function positionsTooClose(a: Point, b: Point, minSep = STAGING_MIN_SEP): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) < minSep
}

export function occupiedRinkPositions(
  events: ProgramEvent[],
  options?: { excludeEventId?: string; extra?: Point[] },
): Point[] {
  const out: Point[] = []
  for (const e of events) {
    if (options?.excludeEventId && e.id === options.excludeEventId) continue
    const p = eventMarkerPos(e)
    if (p) out.push(p)
  }
  if (options?.extra?.length) out.push(...options.extra)
  return out
}

/** Next non-overlapping slot in the top-left staging band (left→right, then down). */
export function resolveStagingPosition(
  events: ProgramEvent[],
  options?: { excludeEventId?: string; extra?: Point[] },
): Point {
  const occupied = occupiedRinkPositions(events, options)

  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 16; col++) {
      const candidate = clampToRink({
        x: STAGING_ORIGIN.x + col * STAGING_STEP_X,
        y: STAGING_ORIGIN.y - row * STAGING_STEP_Y,
      })
      if (!occupied.some((p) => positionsTooClose(candidate, p))) return candidate
    }
  }

  return clampToRink({
    x: STAGING_ORIGIN.x,
    y: STAGING_ORIGIN.y - 6 * STAGING_STEP_Y,
  })
}

/** Stage at unobscured viewport center; spiral outward when occupied. */
export function resolveVisibleStagingPosition(
  events: ProgramEvent[],
  ctx: RinkViewportContext | null,
  options?: { excludeEventId?: string; extra?: Point[] },
): Point {
  if (!ctx || ctx.canvasView.w <= 0 || ctx.canvasView.h <= 0) {
    return resolveStagingPosition(events, options)
  }

  const seed = visibleRinkCenterMeters(ctx)
  if (!seed) return resolveStagingPosition(events, options)

  const occupied = occupiedRinkPositions(events, options)
  const seedClamped = clampToRink(seed)
  if (!occupied.some((p) => positionsTooClose(seedClamped, p))) return seedClamped

  for (let ring = 1; ring <= 24; ring++) {
    const samples = ring * 8
    const dist = ring * STAGING_STEP_X
    for (let i = 0; i < samples; i++) {
      const angle = (i / samples) * Math.PI * 2
      const candidate = clampToRink({
        x: seedClamped.x + Math.cos(angle) * dist,
        y: seedClamped.y + Math.sin(angle) * dist,
      })
      if (!occupied.some((p) => positionsTooClose(candidate, p))) return candidate
    }
  }

  return resolveStagingPosition(events, options)
}

export function clampToRink(pos: Point): Point {
  return {
    x: Math.round(Math.max(-RINK_X, Math.min(RINK_X, pos.x)) * 10) / 10,
    y: Math.round(Math.max(-RINK_Y, Math.min(RINK_Y, pos.y)) * 10) / 10,
  }
}

/** Marker anchor shown on the rink (exit preferred over entry). */
export function eventMarkerPos(event: ProgramEvent): Point | null {
  return event.exit?.pos ?? event.entry?.pos ?? null
}

export function eventIsPlaced(event: ProgramEvent): boolean {
  return eventMarkerPos(event) != null
}

/** Whether this event should render an interactive rink marker. */
export function showEventOnRink(event: ProgramEvent, events: ProgramEvent[]): boolean {
  if (!eventMarkerPos(event)) return false
  if (isCompiledStepSequence(event, events)) return false
  if (isCompiledChoreoSequence(event, events)) return false
  return true
}

/** True when every scored element row has a rink anchor (exit or entry). */
export function programElementsPlacementComplete(doc: ProgramDocument): boolean {
  const elements = doc.events.filter((e) => e.kind === 'element' && e.element)
  if (!elements.length) return false
  return elements.every(eventIsPlaced)
}

export type MarkerGlyph = 'jump' | 'spin' | 'step' | 'expressive' | 'pose' | 'choreo' | 'element'

/** Choreographic-Sequence-eligible: a raw `choreo` movement, or its compiled ChSq1 container. */
function isChoreoGlyphMarker(event: Pick<ProgramEvent, 'kind' | 'element'>): boolean {
  if (event.kind === 'choreo') return true
  if (event.element?.type === 'step_sequence') {
    const prefix = seqPrefixFromCode(event.element.code ?? '')
    return prefix === 'ChSq'
  }
  return false
}

function isExpressiveMarker(event: Pick<ProgramEvent, 'kind' | 'element'>): boolean {
  return event.kind === 'theatrical'
}

export function markerGlyphForEvent(event: ProgramEvent): MarkerGlyph {
  if (event.kind === 'pose') return 'pose'
  if (isChoreoGlyphMarker(event)) return 'choreo'
  if (isExpressiveMarker(event)) return 'expressive'
  if (event.element?.type?.includes('jump')) return 'jump'
  if (event.element?.type === 'spin') return 'spin'
  if (event.element?.type === 'step_sequence' || event.element?.type?.includes('step')) return 'step'
  if (event.kind === 'step' || event.kind === 'transition') return 'step'
  if (event.element) return 'element'
  return 'step'
}

export function markerGlyphFromInferred(
  inferred: Pick<ProgramEvent, 'kind' | 'element'>,
): MarkerGlyph {
  if (inferred.kind === 'pose') return 'pose'
  if (isChoreoGlyphMarker(inferred)) return 'choreo'
  if (isExpressiveMarker(inferred)) return 'expressive'
  if (inferred.element?.type?.includes('jump')) return 'jump'
  if (inferred.element?.type === 'spin') return 'spin'
  if (inferred.element?.type === 'step_sequence' || inferred.element?.type?.includes('step')) {
    return 'step'
  }
  if (inferred.kind === 'step' || inferred.kind === 'transition') return 'step'
  return 'element'
}

export function placementPayloadFromEvent(event: ProgramEvent): PlacementPayload | null {
  if (event.kind === 'theatrical') {
    return {
      code: event.label ?? event.beat?.intent ?? 'beat',
      mode: 'theatrical',
      theatrical: {
        intent: event.beat?.intent ?? 'custom.moment',
        focus: event.beat?.focus,
        durationSec: event.time.durationSec,
      },
    }
  }
  if (!event.element) return null
  const code = event.element.code
  const t = event.element.type ?? ''
  if (t === 'spin') return { code, mode: 'spin' }
  if (t.includes('jump')) return { code, mode: 'jump' }
  return { code, mode: 'step' }
}

/** First unplaced program row that matches a staged builder payload (post–clear-ice replan). */
export function findUnplacedEventForPayload(
  events: ProgramEvent[],
  payload: PlacementPayload,
): ProgramEvent | null {
  const candidates: ProgramEvent[] = []
  for (const e of events) {
    if (eventIsPlaced(e)) continue
    const code = e.element?.code ?? e.label ?? ''
    if (code !== payload.code) continue
    if (payload.mode === 'theatrical') {
      if (e.kind !== 'theatrical') continue
      const intent = payload.expressionId ?? payload.theatrical?.intent
      if (intent && e.beat?.intent && e.beat.intent !== intent) continue
      if (payload.expressionId && e.expressionId && e.expressionId !== payload.expressionId) continue
      if (!payload.expressionId && e.label !== payload.code) continue
      candidates.push(e)
      continue
    }
    if (payload.mode === 'choreo') {
      if (e.kind !== 'choreo') continue
      if (payload.expressionId && e.expressionId !== payload.expressionId) continue
      if (!payload.expressionId && e.label !== payload.code) continue
      candidates.push(e)
      continue
    }
    if (payload.mode === 'pose') {
      if (e.kind !== 'pose') continue
      if (payload.expressionId && e.expressionId !== payload.expressionId) continue
      if (!payload.expressionId && e.label !== payload.code) continue
      candidates.push(e)
      continue
    }
    if (payload.mode === 'jump') {
      if (e.kind === 'element' && e.element?.type?.includes('jump')) candidates.push(e)
      continue
    }
    if (payload.mode === 'spin') {
      if (e.kind === 'element' && e.element?.type === 'spin') candidates.push(e)
      continue
    }
    if (
      e.kind === 'step' ||
      e.element?.type === 'step_sequence' ||
      e.element?.type === 'step_turn' ||
      e.element?.type?.includes('step')
    ) {
      candidates.push(e)
    }
  }
  if (!candidates.length) return null
  candidates.sort((a, b) => a.time.startSec - b.time.startSec)
  return candidates[0]
}

export function placePayloadOnEvent(event: ProgramEvent, pos: Point): ProgramEvent {
  const rinkPos = clampToRink(pos)
  return {
    ...event,
    entry: event.entry ? { ...event.entry, pos: rinkPos } : { pos: rinkPos },
    exit: event.exit ? { ...event.exit, pos: rinkPos } : { pos: rinkPos },
  }
}

/** Move entry/exit only — path curves are updated separately on rink drag. */
export function translateEventAnchors(
  event: ProgramEvent,
  newAnchor: Point,
): Pick<ProgramEvent, 'entry' | 'exit'> {
  const anchor = eventMarkerPos(event)
  const target = clampToRink(newAnchor)
  if (!anchor) {
    const pos = target
    return {
      entry: event.entry ? { ...event.entry, pos } : { pos },
      exit: event.exit ? { ...event.exit, pos } : { pos },
    }
  }

  const dx = target.x - anchor.x
  const dy = target.y - anchor.y
  const shift = (p: Point): Point => clampToRink({ x: p.x + dx, y: p.y + dy })

  const patch: Pick<ProgramEvent, 'entry' | 'exit'> = {}
  if (event.entry?.pos) patch.entry = { ...event.entry, pos: shift(event.entry.pos) }
  if (event.exit?.pos) patch.exit = { ...event.exit, pos: shift(event.exit.pos) }
  return patch
}

/** Move entry, exit, and any path geometry by delta; preserves entry↔exit offset. */
export function translateEventGeometry(
  event: ProgramEvent,
  newAnchor: Point,
): Pick<ProgramEvent, 'entry' | 'exit' | 'path' | 'pathCurve'> {
  const anchor = eventMarkerPos(event)
  const target = clampToRink(newAnchor)
  if (!anchor) {
    const pos = target
    return {
      entry: event.entry ? { ...event.entry, pos } : { pos },
      exit: event.exit ? { ...event.exit, pos } : { pos },
    }
  }

  const dx = target.x - anchor.x
  const dy = target.y - anchor.y
  const shift = (p: Point): Point => clampToRink({ x: p.x + dx, y: p.y + dy })

  const patch: Pick<ProgramEvent, 'entry' | 'exit' | 'path' | 'pathCurve'> = {}
  if (event.entry?.pos) patch.entry = { ...event.entry, pos: shift(event.entry.pos) }
  if (event.exit?.pos) patch.exit = { ...event.exit, pos: shift(event.exit.pos) }

  if (event.path?.length) patch.path = event.path.map(shift)
  if (event.pathCurve?.segments?.length) {
    patch.pathCurve = {
      kind: 'bezier',
      segments: event.pathCurve.segments.map((seg) => ({
        p0: shift(seg.p0),
        p1: shift(seg.p1),
        p2: shift(seg.p2),
        p3: shift(seg.p3),
      })),
    }
  }
  return patch
}

export function inferEventFromPlacement(
  code: string,
  mode: BuilderMode,
  options?: {
    theatrical?: TheatricalPlacement
    expressionId?: string
    focus?: string
  },
): Pick<ProgramEvent, 'kind' | 'element' | 'label' | 'beat' | 'expressionId'> {
  if (mode === 'theatrical') {
    const intent = options?.expressionId ?? options?.theatrical?.intent ?? 'custom.moment'
    return {
      kind: 'theatrical',
      label: code,
      expressionId: intent,
      beat: {
        intent,
        focus: options?.focus ?? options?.theatrical?.focus,
      },
    }
  }
  if (mode === 'choreo') {
    return {
      kind: 'choreo',
      label: code,
      expressionId: options?.expressionId,
    }
  }
  if (mode === 'pose') {
    return {
      kind: 'pose',
      label: code,
      expressionId: options?.expressionId,
    }
  }
  if (mode === 'spin') {
    return {
      kind: 'element',
      label: code,
      element: { code, type: 'spin' },
    }
  }
  if (mode === 'jump') {
    const type = code.includes('+') ? 'jump_combo' : 'jump'
    return {
      kind: 'element',
      label: code,
      element: { code, type },
    }
  }
  if (/^(StSq|ChSq|Cho)\d/.test(code)) {
    return {
      kind: 'element',
      label: code,
      element: { code, type: 'step_sequence' },
    }
  }
  if (mode === 'step' && code) {
    return {
      kind: 'step',
      label: code,
      element: { code, type: 'step_turn' },
    }
  }
  return {
    kind: 'step',
    label: code,
  }
}

export function nextEventId(events: ProgramEvent[], prefix = 'e'): string {
  let max = 0
  const re = new RegExp(`^${prefix}(\\d+)$`)
  for (const e of events) {
    const m = re.exec(e.id)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `${prefix}${max + 1}`
}

export const PLACEMENT_MIME = 'application/x-edges-placement'

export function encodePlacementPayload(p: PlacementPayload): string {
  return JSON.stringify(p)
}

export function decodePlacementPayload(raw: string): PlacementPayload | null {
  try {
    const p = JSON.parse(raw) as PlacementPayload
    if (p?.code && p?.mode) {
      if (p.mode === 'theatrical' && !p.expressionId && !p.theatrical?.intent) {
        return { ...p, theatrical: { intent: 'custom.moment', ...p.theatrical } }
      }
      return p
    }
  } catch {
    /* ignore */
  }
  return null
}
