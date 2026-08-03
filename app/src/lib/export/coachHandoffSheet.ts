/**
 * Coach handoff — chapterized sequence tables + per-chapter rink maps (EXPORT_PROJECTIONS v1).
 * Pure on ProgramDocument; no store imports.
 */

import {
  buildSequenceOrderIndex,
  getChapterizedSequence,
  getProgramTitle,
} from '../document/read'
import { pathToSvgD, RINK_W, toSvg } from '../rink/coords'
import {
  rinkSheetLayout,
  rinkVerticalLine,
  renderHockeyMarkingsSvg,
} from '../rink/rinkSheetInViewBox'
import { resolveRinkMarkings, type RinkLinePreset } from '../rink/rinkMarkings'
import { eventMarkerPos, showEventOnRink } from '../studio/placement'
import { pathDirectionMarkersForEvent } from '../studio/pathDirectionMarkers'
import { markerGlyphForEvent } from '../studio/placement'
import { resolveGlyphSpec, type GlyphPrefOverrides } from '../studio/glyphRegistry'
import { clampGlyphScale, GLYPH_SIZE_DEFAULT } from '../studio/glyphs'
import {
  handoffGlyphMarkerSvg,
  handoffOrderBadgeAnchor,
  handoffOrderBadgeSvg,
} from './handoffGlyphSvg'
import { resolveHandoffCssVar } from './handoffTheme'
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
  /**
   * Coach's actual glyph shape/color customization (`glyphOverrides` store) — the module stays
   * pure/headless (no store import, see header), so the UI call site reads the live store value
   * and passes it in. Omitted (e.g. in tests) falls back to the bare canonical spec, which is
   * NOT what any coach actually sees in Studio — every profile ships with its own override set
   * from first run (see `SHIPPED_GLYPH_PREF_OVERRIDES`).
   */
  glyphOverrides?: GlyphPrefOverrides
  /** Coach's Studio "Glyph size" preference (`glyphScale` store, 0.75–2). Defaults to 1. */
  glyphScale?: number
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

/** SVG canvas for rink embed (2:1 sheet). */
export const HANDOFF_MAP_SVG_WIDTH = 560
export const HANDOFF_MAP_SVG_HEIGHT = 280

/**
 * Glyph radius/stroke/symbol-size constants (glyphs.ts LAYOUT_BASE) are fixed absolute SVG
 * units, not proportional to the rink. Studio's RinkStage renders at ~14 SVG units per rink
 * meter by default (`rinkScale` in RinkStage.svelte); this map renders the same 60m rink at
 * HANDOFF_MAP_SVG_WIDTH / RINK_W ≈ 9.33 units per meter — a smaller canvas, so those fixed-unit
 * glyphs would otherwise cover a visibly larger share of the rink here than they do in Studio
 * (~1.5x oversized, worst on stroke-based marks like the spin sweep and pose outline, which read
 * as "thick" rather than just "bigger"). Scale glyph sizing down by the canvas ratio so glyphs
 * hold the same proportion of the rink here as they do in Studio's default view.
 */
const STUDIO_DEFAULT_PX_PER_M = 14
/**
 * On top of parity, print glyphs a bit larger than Studio's own proportion — the handoff map's
 * path stroke (HANDOFF_PATH_STROKE) reads thicker on paper than the blade path does on screen,
 * so glyphs need extra presence to stay legible against it (Stefan, 2026-08-03: "20-40%").
 */
const HANDOFF_GLYPH_PRINT_BOOST = 1.3
const HANDOFF_GLYPH_PARITY_SCALE =
  (HANDOFF_MAP_SVG_WIDTH / RINK_W / STUDIO_DEFAULT_PX_PER_M) * HANDOFF_GLYPH_PRINT_BOOST

/** Studio ProgramMap path stroke (non-selected). */
export const HANDOFF_PATH_STROKE = 1.6
export const HANDOFF_PATH_OPACITY = 0.88

/** Live theme value (forced-light override first, else the DOM), else the print fallback. */
function livePrintColor(cssVar: string, fallback: string): string {
  return resolveHandoffCssVar(cssVar) ?? fallback
}

/**
 * Studio-adjacent print palette — cool ice field + blade-tracing teal. The accent/path/arrow/
 * badge-ring colors read live from Studio's --accent-teal (same token ProgramMap draws the
 * blade path with) so the export always matches what the coach currently sees on screen,
 * falling back to the fixed teal below only outside a browser (tests, SSR).
 */
export const HANDOFF_PRINT = {
  pageBg: '#f2f4f8',
  ink: '#1c2430',
  edge: '#5c6b7a',
  get accent() {
    return livePrintColor('--accent-teal', '#2a7a78')
  },
  accentLight: '#d4ebe8',
  ice: '#eef3f8',
  boards: '#3d4a57',
  center: '#c62828',
  quarter: '#1e5bb8',
  goal: '#c62828',
  faceoff: '#1e5bb8',
  get path() {
    return livePrintColor('--accent-teal', '#2a7a78')
  },
  pathGlow: '#8fd4cc',
  markerFill: '#ffffff',
  markerStroke: '#2a7a78',
  get badgeRing() {
    return livePrintColor('--accent-teal', '#2a7a78')
  },
  badgeText: '#1c2430',
  get arrow() {
    return livePrintColor('--accent-teal', '#2a7a78')
  },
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

/** Full canvas, same for every chapter panel — a per-chapter auto-crop looked "reset" but
 *  meant the rink lines/scale shifted from panel to panel, breaking the coach's sense of
 *  where on the ice each chapter sits. */
function fullMapViewBox(canvasW: number, canvasH: number): HandoffMapViewBox {
  return { minX: 0, minY: 0, width: canvasW, height: canvasH }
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
  const viewBox = fullMapViewBox(width, height)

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
    const spec = resolveGlyphSpec(glyph, options.glyphOverrides ?? {})
    const coachScale = clampGlyphScale(options.glyphScale ?? GLYPH_SIZE_DEFAULT)
    parts.push(
      // scale carries the coach's own Studio "Glyph size" preference (legitimately clamped to
      // 0.75-2, same range as the slider). uiScale carries the canvas-density correction below —
      // it must NOT go through `scale`, since glyphLayoutMetrics's clamp would silently cap our
      // ~0.667 correction at that same 0.75 floor.
      `<g>${handoffGlyphMarkerSvg(spec, sx, sy, coachScale, HANDOFF_GLYPH_PARITY_SCALE)}</g>`,
    )
    // Badge size/offset are an export-only device with no Studio equivalent to match — kept at
    // their own already-tuned scale (1) rather than shrunk by the glyph parity correction below,
    // so the order number stays legible on paper regardless of glyph art size.
    const anchor = handoffOrderBadgeAnchor(sx, sy, n)
    badges.push({ bx: anchor.bx, by: anchor.by, r: anchor.r, order: n })
    parts.push(
      handoffOrderBadgeSvg(
        anchor.bx,
        anchor.by,
        anchor.r,
        n,
        HANDOFF_PRINT.badgeRing,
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
