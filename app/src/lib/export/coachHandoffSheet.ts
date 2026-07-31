/**
 * Coach handoff — chapterized sequence tables + per-chapter rink maps (EXPORT_PROJECTIONS v1).
 * Pure on ProgramDocument; no store imports.
 */

import {
  buildSequenceOrderIndex,
  getChapterizedSequence,
  getProgramTitle,
} from '../document/read'
import { pathToSvgD, toSvg } from '../rink/coords'
import {
  rinkSheetLayout,
  rinkVerticalLine,
  renderHockeyMarkingsSvg,
  type RinkSheetLayout,
} from '../rink/rinkSheetInViewBox'
import { resolveRinkMarkings, type RinkLinePreset } from '../rink/rinkMarkings'
import { eventMarkerPos, showEventOnRink } from '../studio/placement'
import { pathDirectionMarkersForEvent } from '../studio/pathDirectionMarkers'
import { markerGlyphForEvent } from '../studio/placement'
import { resolveGlyphSpec } from '../studio/glyphRegistry'
import {
  handoffGlyphMarkerSvg,
  handoffOrderBadgeAnchor,
  handoffOrderBadgeSvg,
  HANDOFF_GLYPH_SCALE,
  HANDOFF_GLYPH_UI_SCALE,
} from './handoffGlyphSvg'
import type { ProgramChapter, ProgramDocument, ProgramEvent } from '../types'

export interface CoachHandoffOptions {
  /** Direction chevrons along blade paths (default true for handoff). */
  showPathDirectionMarkers: boolean
  /** Athlete display label (local profile — not in `.edges`). */
  athleteLabel?: string
  /** Transverse line placement — defaults to coach studio prefs when omitted. */
  rinkLinePreset?: RinkLinePreset
  /** Goal lines + face-off circles — defaults to coach studio prefs when omitted. */
  showHockeyMarkers?: boolean
}

export interface HandoffMapBadge {
  /** Position in map SVG canvas units (full coordinate space). */
  bx: number
  by: number
  r: number
  order: number
}

export interface HandoffMapViewBox {
  minX: number
  minY: number
  width: number
  height: number
}

export const DEFAULT_COACH_HANDOFF_OPTIONS: CoachHandoffOptions = {
  showPathDirectionMarkers: true,
}

export type HandoffEventRow = {
  kind: 'event'
  index: number
  timeLabel: string
  code: string
  eventId: string
}

/** One chapter (or unchaptered / whole-program bucket) with its own table + rink map. */
export interface HandoffChapterSection {
  label: string
  rows: HandoffEventRow[]
  mapSvg: string
  mapBadges: HandoffMapBadge[]
  mapViewBox: HandoffMapViewBox
}

export interface CoachHandoffSheet {
  title: string
  athleteLabel: string
  sections: HandoffChapterSection[]
}

/** SVG canvas for rink embed (2:1 sheet — matches ProgramMap scale model). */
export const HANDOFF_MAP_SVG_WIDTH = 560
export const HANDOFF_MAP_SVG_HEIGHT = 280

/** Studio ProgramMap path stroke (non-selected). */
export const HANDOFF_PATH_STROKE = 1.6
export const HANDOFF_PATH_OPACITY = 0.88

const MAP_BOUNDS_PAD = 14

/** Studio-adjacent print palette — cool ice field + blade-tracing teal. */
export const HANDOFF_PRINT = {
  pageBg: '#f2f4f8',
  ink: '#1c2430',
  edge: '#5c6b7a',
  accent: '#2a7a78',
  accentLight: '#d4ebe8',
  ice: '#eef3f8',
  boards: '#3d4a57',
  center: '#c62828',
  quarter: '#1e5bb8',
  goal: '#c62828',
  faceoff: '#1e5bb8',
  path: '#2a7a78',
  pathGlow: '#8fd4cc',
  markerFill: '#ffffff',
  markerStroke: '#2a7a78',
  badgeFill: '#1c2430',
  badgeText: '#ffffff',
  arrow: '#2a7a78',
  tableHeader: '#e4eaef',
  tableBorder: '#c8d4de',
  tableStripe: '#f7f9fc',
} as const

function formatHandoffTime(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function eventCodeLabel(event: ProgramEvent): string {
  return event.element?.code ?? event.label?.trim() ?? event.id
}

function chapterLabel(chapter: ProgramChapter): string {
  return chapter.label?.trim() || 'Chapter'
}

export function chapterSectionLabel(chapter: ProgramChapter): string {
  return `${chapterLabel(chapter)} · ${formatHandoffTime(chapter.startSec)}–${formatHandoffTime(chapter.endSec)}`
}

export function buildHandoffEventRows(
  events: ProgramEvent[],
  orderIndex: ReadonlyMap<string, number>,
): HandoffEventRow[] {
  const rows: HandoffEventRow[] = []
  for (const event of events) {
    const n = orderIndex.get(event.id)
    if (n == null) continue
    rows.push({
      kind: 'event',
      index: n,
      timeLabel: formatHandoffTime(event.time.startSec),
      code: eventCodeLabel(event),
      eventId: event.id,
    })
  }
  return rows
}

/** Flat chapterized rows (event rows only) — for tests and row-count checks. */
export function buildHandoffSequenceRows(doc: ProgramDocument): HandoffEventRow[] {
  const orderIndex = buildSequenceOrderIndex(doc)
  const { chapters, unchaptered } = getChapterizedSequence(doc)
  const rows: HandoffEventRow[] = []

  for (const bucket of chapters) {
    rows.push(...buildHandoffEventRows(bucket.events, orderIndex))
  }
  rows.push(...buildHandoffEventRows(unchaptered, orderIndex))
  return rows
}

function collectChapterSvgPoints(
  events: ProgramEvent[],
  orderIndex: ReadonlyMap<string, number>,
  width: number,
  height: number,
): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = []

  for (const event of events) {
    if (event.path?.length) {
      for (const p of event.path) {
        const svg = toSvg(p.x, p.y, width, height)
        points.push({ x: svg.sx, y: svg.sy })
      }
    }
    if (event.pathCurve?.segments?.length) {
      for (const seg of event.pathCurve.segments) {
        for (const pt of [seg.p0, seg.p1, seg.p2, seg.p3]) {
          const svg = toSvg(pt.x, pt.y, width, height)
          points.push({ x: svg.sx, y: svg.sy })
        }
      }
    }

    if (!showEventOnRink(event, events)) continue
    const pos = eventMarkerPos(event)
    if (!pos) continue
    const { sx, sy } = toSvg(pos.x, pos.y, width, height)
    points.push({ x: sx, y: sy })

    const n = orderIndex.get(event.id)
    if (n == null) continue
    const anchor = handoffOrderBadgeAnchor(sx, sy, n, HANDOFF_GLYPH_SCALE, HANDOFF_GLYPH_UI_SCALE)
    points.push({ x: anchor.bx, y: anchor.by })
    points.push({ x: anchor.bx - anchor.r, y: anchor.by - anchor.r })
    points.push({ x: anchor.bx + anchor.r, y: anchor.by + anchor.r })
    points.push({ x: anchor.bx - anchor.r, y: anchor.by + anchor.r })
    points.push({ x: anchor.bx + anchor.r, y: anchor.by - anchor.r })
  }

  return points
}

export function computeChapterMapViewBox(
  events: ProgramEvent[],
  orderIndex: ReadonlyMap<string, number>,
  sheet: RinkSheetLayout,
  canvasW: number,
  canvasH: number,
): HandoffMapViewBox {
  const full: HandoffMapViewBox = { minX: 0, minY: 0, width: canvasW, height: canvasH }
  const points = collectChapterSvgPoints(events, orderIndex, canvasW, canvasH)
  if (!points.length) return full

  let minX = Math.min(...points.map((p) => p.x))
  let maxX = Math.max(...points.map((p) => p.x))
  let minY = Math.min(...points.map((p) => p.y))
  let maxY = Math.max(...points.map((p) => p.y))

  minX -= MAP_BOUNDS_PAD
  maxX += MAP_BOUNDS_PAD
  minY -= MAP_BOUNDS_PAD
  maxY += MAP_BOUNDS_PAD

  const iceMinX = sheet.ox
  const iceMinY = sheet.oy
  const iceMaxX = sheet.ox + sheet.w
  const iceMaxY = sheet.oy + sheet.h

  minX = Math.max(iceMinX, minX)
  minY = Math.max(iceMinY, minY)
  maxX = Math.min(iceMaxX, maxX)
  maxY = Math.min(iceMaxY, maxY)

  const width = Math.max(1, maxX - minX)
  const height = Math.max(1, maxY - minY)
  return { minX, minY, width, height }
}

function resolveHandoffMarkings(options: CoachHandoffOptions) {
  return resolveRinkMarkings(
    options.rinkLinePreset ?? 'isu_quarter',
    options.showHockeyMarkers ?? false,
  )
}

export function buildHandoffMapSvg(
  events: ProgramEvent[],
  options: CoachHandoffOptions,
  orderIndex: ReadonlyMap<string, number>,
): { svg: string; badges: HandoffMapBadge[]; viewBox: HandoffMapViewBox } {
  const width = HANDOFF_MAP_SVG_WIDTH
  const height = HANDOFF_MAP_SVG_HEIGHT
  const sheet = rinkSheetLayout(width, height)
  const viewBox = computeChapterMapViewBox(events, orderIndex, sheet, width, height)

  const board = {
    x: sheet.ox + sheet.line / 2,
    y: sheet.oy + sheet.line / 2,
    width: sheet.w - sheet.line,
    height: sheet.h - sheet.line,
    rx: Math.max(0, sheet.corner - sheet.line / 2),
  }
  const centerLine = rinkVerticalLine(0, width, height, 'marking')
  const markings = resolveHandoffMarkings(options)
  const quarterLines = [-markings.blueLineOffsetM, markings.blueLineOffsetM] as const
  const badges: HandoffMapBadge[] = []

  const parts: string[] = []
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}" width="${width}" height="${height}">`,
  )
  parts.push(
    `<rect x="0" y="0" width="${width}" height="${height}" fill="${HANDOFF_PRINT.ice}"/>`,
  )
  parts.push(
    `<rect x="${sheet.ox}" y="${sheet.oy}" width="${sheet.w}" height="${sheet.h}" rx="${sheet.corner}" fill="${HANDOFF_PRINT.ice}"/>`,
  )
  parts.push(
    `<rect x="${board.x}" y="${board.y}" width="${board.width}" height="${board.height}" rx="${board.rx}" fill="none" stroke="${HANDOFF_PRINT.boards}" stroke-width="${sheet.line}"/>`,
  )

  for (const xm of quarterLines) {
    const line = rinkVerticalLine(xm, width, height, 'marking')
    parts.push(
      `<line x1="${line.x1}" y1="${line.y1}" x2="${line.x2}" y2="${line.y2}" stroke="${HANDOFF_PRINT.quarter}" stroke-width="${sheet.line}" opacity="0.85"/>`,
    )
  }
  parts.push(
    `<line x1="${centerLine.x1}" y1="${centerLine.y1}" x2="${centerLine.x2}" y2="${centerLine.y2}" stroke="${HANDOFF_PRINT.center}" stroke-width="${sheet.line}"/>`,
  )
  parts.push(
    ...renderHockeyMarkingsSvg(markings, width, height, sheet.line, {
      goal: HANDOFF_PRINT.goal,
      faceoff: HANDOFF_PRINT.faceoff,
    }),
  )

  for (const event of events) {
    const d = pathToSvgD(event, width, height)
    if (d) {
      parts.push(
        `<path d="${d}" fill="none" stroke="${HANDOFF_PRINT.path}" stroke-width="${HANDOFF_PATH_STROKE}" stroke-linecap="round" opacity="${HANDOFF_PATH_OPACITY}"/>`,
      )
    }
  }

  if (options.showPathDirectionMarkers) {
    for (const event of events) {
      const d = pathToSvgD(event, width, height)
      if (!d) continue
      for (const marker of pathDirectionMarkersForEvent(event)) {
        const p = toSvg(marker.x, marker.y, width, height)
        const tip = toSvg(
          marker.x + Math.cos(marker.angleRad) * 0.35,
          marker.y + Math.sin(marker.angleRad) * 0.35,
          width,
          height,
        )
        const angleDeg = (Math.atan2(tip.sy - p.sy, tip.sx - p.sx) * 180) / Math.PI + 180
        parts.push(
          `<path d="M -4.5 0 L 4 -3.2 L 4 3.2 Z" fill="${HANDOFF_PRINT.arrow}" opacity="0.82" transform="translate(${p.sx} ${p.sy}) rotate(${angleDeg})"/>`,
        )
      }
    }
  }

  for (const event of events) {
    if (!showEventOnRink(event, events)) continue
    const pos = eventMarkerPos(event)
    if (!pos) continue
    const n = orderIndex.get(event.id)
    if (n == null) continue
    const { sx, sy } = toSvg(pos.x, pos.y, width, height)
    const glyph = markerGlyphForEvent(event)
    const spec = resolveGlyphSpec(glyph, {})
    parts.push(
      `<g>${handoffGlyphMarkerSvg(spec, sx, sy, HANDOFF_GLYPH_SCALE, HANDOFF_GLYPH_UI_SCALE)}</g>`,
    )
    const anchor = handoffOrderBadgeAnchor(sx, sy, n, HANDOFF_GLYPH_SCALE, HANDOFF_GLYPH_UI_SCALE)
    badges.push({ bx: anchor.bx, by: anchor.by, r: anchor.r, order: n })
    parts.push(
      handoffOrderBadgeSvg(
        anchor.bx,
        anchor.by,
        anchor.r,
        n,
        HANDOFF_PRINT.badgeFill,
        HANDOFF_PRINT.badgeText,
      ),
    )
  }

  parts.push('</svg>')
  return { svg: parts.join(''), badges, viewBox }
}

function buildHandoffSection(
  label: string,
  events: ProgramEvent[],
  options: CoachHandoffOptions,
  orderIndex: ReadonlyMap<string, number>,
): HandoffChapterSection {
  const map = buildHandoffMapSvg(events, options, orderIndex)
  return {
    label,
    rows: buildHandoffEventRows(events, orderIndex),
    mapSvg: map.svg,
    mapBadges: map.badges,
    mapViewBox: map.viewBox,
  }
}

export function buildCoachHandoffSheet(
  doc: ProgramDocument,
  options: CoachHandoffOptions = DEFAULT_COACH_HANDOFF_OPTIONS,
): CoachHandoffSheet {
  const orderIndex = buildSequenceOrderIndex(doc)
  const { chapters, unchaptered } = getChapterizedSequence(doc)
  const sections: HandoffChapterSection[] = []

  for (const bucket of chapters) {
    if (!bucket.events.length) continue
    sections.push(
      buildHandoffSection(chapterSectionLabel(bucket.chapter), bucket.events, options, orderIndex),
    )
  }

  if (unchaptered.length) {
    const label = chapters.length ? 'Unchaptered' : getProgramTitle(doc)
    sections.push(buildHandoffSection(label, unchaptered, options, orderIndex))
  }

  return {
    title: getProgramTitle(doc),
    athleteLabel: options.athleteLabel?.trim() || 'Athlete',
    sections,
  }
}

export function handoffPdfFilename(title: string): string {
  const slug =
    title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'program'
  return `${slug}-handoff.pdf`
}
