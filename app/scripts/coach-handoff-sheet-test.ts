/**
 * Coach handoff one-pager PDF — sheet + map SVG + PDF smoke.
 * Run: npx vite-node scripts/coach-handoff-sheet-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { buildSequenceOrderIndex } from '../src/lib/document/read'
import {
  buildCoachHandoffSheet,
  buildHandoffMapSvg,
  buildHandoffSequenceRows,
  HANDOFF_MAP_SVG_HEIGHT,
  HANDOFF_MAP_SVG_WIDTH,
  handoffPdfFilename,
} from '../src/lib/export/coachHandoffSheet'
import {
  buildCoachHandoffPdfBlob,
  layoutHandoffSequence,
  measureRows,
} from '../src/lib/export/coachHandoffPdf'
import { loadHandoffWordmarkImage } from '../src/lib/export/handoffBrand'
import { setHandoffThemeCssVars } from '../src/lib/export/handoffTheme'
import { GLYPH_SYMBOL_CHAM_SPIRAL } from '../src/lib/studio/glyphs'
import { markerGlyphForEvent } from '../src/lib/studio/placement'
import {
  APPENDIX_BOTTOM,
  APPENDIX_COL_W,
  APPENDIX_COLUMNS,
  APPENDIX_TOP,
  buildAppendixUnits,
  buildCoachHandoffOverviewPdfBlob,
  layoutAppendixPages,
} from '../src/lib/export/coachHandoffOverviewPdf'
import type { ProgramDocument } from '../src/lib/types'

const fixturePath = resolve(import.meta.dirname, '../../data/fixtures/example.junior-ladies-sp.json')

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  const doc = JSON.parse(readFileSync(fixturePath, 'utf-8')) as ProgramDocument
  const rows = buildHandoffSequenceRows(doc)
  check('sequence has events', rows.length === doc.events.length)

  const sheet = buildCoachHandoffSheet(doc, { showPathDirectionMarkers: false, athleteLabel: 'Test Athlete' })
  check('title present', sheet.title.length > 0)
  check('athlete label', sheet.athleteLabel === 'Test Athlete')
  check('has sections', sheet.sections.length > 0)
  check('section has map', sheet.sections[0].mapSvg.startsWith('<svg'))
  check('section has viewBox', sheet.sections[0].mapViewBox.width > 0)
  check('section rows', sheet.sections[0].rows.length > 0)
  check('filename slug', handoffPdfFilename('Test Program').endsWith('-handoff.pdf'))

  const orderIndex = buildSequenceOrderIndex(doc)
  const events = doc.events

  // The export must actually render the coach's own glyph shape/color customization, not a
  // fixed fallback spec — every coach profile ships with its own override set from first run
  // (SHIPPED_GLYPH_PREF_OVERRIDES), so a bare `{}` fallback never matches what a coach sees in
  // Studio. Regression guard for that plumbing, not just the map data itself.
  const defaultGlyphMap = buildHandoffMapSvg(events, { showPathDirectionMarkers: false }, orderIndex)
  const overriddenGlyphMap = buildHandoffMapSvg(
    events,
    { showPathDirectionMarkers: false, glyphOverrides: { jump: { shape: 'hexagon', symbol: '' } } },
    orderIndex,
  )
  check('glyph overrides actually change the rendered map', defaultGlyphMap.svg !== overriddenGlyphMap.svg)

  // Beyond the 5 canonical marks, the symbol picker's ~15 other Unicode glyphs (e.g. the shipped
  // spin default, a "cham spiral" char) have no jsPDF/Helvetica coverage either — must render as
  // vector shapes too, not fall through to <text> with the raw character.
  const spiralMap = buildHandoffMapSvg(
    events,
    { showPathDirectionMarkers: false, glyphOverrides: { spin: { symbol: GLYPH_SYMBOL_CHAM_SPIRAL } } },
    orderIndex,
  )
  if (events.some((e) => markerGlyphForEvent(e) === 'spin')) {
    check(
      'cham-spiral symbol renders as a vector shape, not raw text',
      !spiralMap.svg.includes(`>${GLYPH_SYMBOL_CHAM_SPIRAL}<`),
    )
  }

  // Printed sheets must render in light mode regardless of the coach's active Studio theme —
  // proves the forced-theme override actually reaches color resolution, without needing a DOM.
  setHandoffThemeCssVars({ '--jump': '#123456' })
  const forcedThemeMap = buildHandoffMapSvg(events, { showPathDirectionMarkers: false }, orderIndex)
  setHandoffThemeCssVars(null)
  const unforcedThemeMap = buildHandoffMapSvg(events, { showPathDirectionMarkers: false }, orderIndex)
  check('forced theme override changes resolved glyph colors', forcedThemeMap.svg.includes('#123456'))
  check('clearing the override stops applying it', !unforcedThemeMap.svg.includes('#123456'))

  const withArrows = buildHandoffMapSvg(events, { showPathDirectionMarkers: true }, orderIndex)
  const withoutArrows = buildHandoffMapSvg(events, { showPathDirectionMarkers: false }, orderIndex)
  const arrowPath = 'M -4.5 0 L 4 -3.2'
  if (doc.events.some((e) => e.path?.length || e.pathCurve)) {
    check('paths in svg', sheet.sections[0].mapSvg.includes('path d='))
    check('arrows toggle adds chevrons', withArrows.svg.includes(arrowPath))
    check('arrows off fewer chevrons', !withoutArrows.svg.includes(arrowPath))
  }
  check('map badges for elements', sheet.sections[0].mapBadges.length > 0)
  // svg2pdf.js does not reliably honor dominant-baseline — text centering is computed manually
  // instead (see centeredBaselineY in handoffGlyphSvg.ts), so it must not appear in the output.
  check('map svg does not rely on dominant-baseline', !sheet.sections[0].mapSvg.includes('dominant-baseline'))
  check('order badge is a white ring, not a solid fill', sheet.sections[0].mapSvg.includes('fill="#ffffff" stroke='))

  const hockeyMap = buildHandoffMapSvg(
    events,
    { showPathDirectionMarkers: false, rinkLinePreset: 'iihf', showHockeyMarkers: true },
    orderIndex,
  )
  check('hockey handoff has goal lines', hockeyMap.svg.includes('stroke="#c62828"'))
  check('hockey handoff has face-off circles', (hockeyMap.svg.match(/<circle/g) ?? []).length >= 5)
  check('hockey handoff clips to rink edge', hockeyMap.svg.includes('clipPath id="rink-hockey-clip"'))

  // Every chapter panel must render the same full rink at the same scale — a per-chapter
  // auto-crop used to shift the rink lines/scale between panels, breaking the coach's sense
  // of where on the ice each chapter sits.
  const fullViewBox = {
    minX: 0,
    minY: 0,
    width: HANDOFF_MAP_SVG_WIDTH,
    height: HANDOFF_MAP_SVG_HEIGHT,
  }
  const partialChapterMap = buildHandoffMapSvg(events.slice(0, 3), { showPathDirectionMarkers: false }, orderIndex)
  check(
    'partial-chapter map still uses the full rink view box',
    partialChapterMap.viewBox.minX === fullViewBox.minX &&
      partialChapterMap.viewBox.minY === fullViewBox.minY &&
      partialChapterMap.viewBox.width === fullViewBox.width &&
      partialChapterMap.viewBox.height === fullViewBox.height,
  )
  check(
    'every section shares the same view box',
    sheet.sections.every(
      (s) =>
        s.mapViewBox.minX === fullViewBox.minX &&
        s.mapViewBox.minY === fullViewBox.minY &&
        s.mapViewBox.width === fullViewBox.width &&
        s.mapViewBox.height === fullViewBox.height,
    ),
  )

  const longRow = measureRows([
    {
      kind: 'event',
      index: 1,
      timeLabel: '0:00',
      code: 'Spread eagle (inside) with extended label',
      eventId: 'x',
    },
  ])
  const shortRow = measureRows([{ kind: 'event', index: 2, timeLabel: '0:01', code: '2Lo', eventId: 'y' }])
  check('wrap increases row height', longRow[0].lines.length > 1 && longRow[0].heightMm > shortRow[0].heightMm)

  const layout = layoutHandoffSequence(sheet)
  check('layout has pages', layout.pages.length > 0)
  const firstBlock = layout.pages[0].blocks[0]
  check('first page has blocks', layout.pages[0].blocks.length > 0)
  check('first block has rows', firstBlock.measuredRows.length > 0)
  check('linked pane height', firstBlock.paneH >= firstBlock.tableH)
  check('min pane when short table', firstBlock.paneH >= 45 || firstBlock.tableH >= 45)
  check('page numbers set', layout.pages[0].totalPages === layout.pages.length)

  const multiChapterPath = resolve(import.meta.dirname, '../../data/fixtures/scratch.coach-built.json')
  const multiDoc = JSON.parse(readFileSync(multiChapterPath, 'utf-8')) as ProgramDocument
  if ((multiDoc.chapters?.length ?? 0) >= 2) {
    const multiSheet = buildCoachHandoffSheet(multiDoc, { showPathDirectionMarkers: false })
    const multiLayout = layoutHandoffSequence(multiSheet)
    const blocksOnFirst = multiLayout.pages[0]?.blocks.length ?? 0
    if (multiSheet.sections.length >= 2 && multiSheet.sections.every((s) => s.rows.length <= 8)) {
      check('short chapters pack on one page', blocksOnFirst >= 2)
    }
  }

  const tinySection = (label: string, count: number): typeof sheet.sections[0] => ({
    label,
    rows: Array.from({ length: count }, (_, i) => ({
      kind: 'event' as const,
      index: i + 1,
      timeLabel: `0:${String(i).padStart(2, '0')}`,
      code: 'Step',
      eventId: `tiny-${label}-${i}`,
    })),
    mapSvg: sheet.sections[0].mapSvg,
    mapBadges: sheet.sections[0].mapBadges.slice(0, count),
    mapViewBox: sheet.sections[0].mapViewBox,
  })
  const packedSheet = {
    ...sheet,
    sections: [tinySection('Alpha', 3), tinySection('Beta', 3)],
  }
  const packedLayout = layoutHandoffSequence(packedSheet)
  check('two short chapters share a page', packedLayout.pages.length === 1 && packedLayout.pages[0].blocks.length >= 2)

  // Overview layout — page 1 map is covered above via buildHandoffMapSvg; this covers the
  // page 2+ technical appendix table (flat sequence, no diagram, N-column reflow).
  const appendixRowCount = (units: ReturnType<typeof buildAppendixUnits>) =>
    units.filter((u) => u.kind === 'row').length
  const singleChapterUnits = buildAppendixUnits(doc)
  check('appendix has a unit per event', appendixRowCount(singleChapterUnits) === doc.events.length)

  const multiChapterUnits = buildAppendixUnits(multiDoc)
  check(
    'appendix preserves every event across chapters',
    appendixRowCount(multiChapterUnits) === multiDoc.events.length,
  )
  const chapterHeaderCount = multiChapterUnits.filter((u) => u.kind === 'chapterHeader').length
  check('appendix has a header per chapter group', chapterHeaderCount >= (multiDoc.chapters?.length ?? 0))

  const appendixPages = layoutAppendixPages(multiChapterUnits)
  check('appendix layout produces at least one page', appendixPages.length > 0)
  const allPlacements = appendixPages.flatMap((p) => p.placements)
  check(
    'every placement sits within the page column grid',
    allPlacements.every(
      (p) =>
        p.y >= APPENDIX_TOP &&
        p.y + p.unit.h <= APPENDIX_BOTTOM + 0.01 &&
        p.x >= 0 &&
        p.x < APPENDIX_COLUMNS * (APPENDIX_COL_W + 20),
    ),
  )
  check(
    'no chapter header is stranded as the last unit in its column',
    appendixPages.every((page) => {
      const byColumn = new Map<number, typeof page.placements>()
      for (const placement of page.placements) {
        const bucket = byColumn.get(placement.x) ?? []
        bucket.push(placement)
        byColumn.set(placement.x, bucket)
      }
      return Array.from(byColumn.values()).every((col) => col[col.length - 1]?.unit.kind !== 'chapterHeader')
    }),
  )

  if (typeof DOMParser !== 'undefined') {
    const wordmark = await loadHandoffWordmarkImage()
    check('wordmark loads', wordmark.dataUrl.startsWith('data:image/png'))
    const blob = await buildCoachHandoffPdfBlob(layout)
    check('pdf blob size', blob.size > 800)
    check('pdf mime', blob.type === 'application/pdf' || blob.type === '')

    const overviewBlob = await buildCoachHandoffOverviewPdfBlob(doc, {
      showPathDirectionMarkers: true,
      athleteLabel: 'Test Athlete',
    })
    check('overview pdf blob size', overviewBlob.size > 800)
  } else {
    console.log('[SKIP]: PDF blob test — DOMParser unavailable in this runtime')
  }

  if (failed) {
    console.error(`[ERROR]: ${failed} coach-handoff test(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: coach-handoff-sheet-test passed')
}

main().catch((err) => {
  console.error('[ERROR]:', err)
  process.exit(1)
})
