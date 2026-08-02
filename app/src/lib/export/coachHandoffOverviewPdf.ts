/**
 * Coach handoff — overview layout (EXPORT_PROJECTIONS v1, experimental variant).
 * Page 1: one landscape page, one full-program rink map. Page 2+: a flat sequence
 * table (technical appendix), no diagram. A configuration choice alongside the mature
 * per-chapter layout in coachHandoffPdf.ts, not a replacement for it.
 */

import { jsPDF } from 'jspdf'
import { buildSequenceOrderIndex, getChapterizedSequence, getProgramTitle } from '../document/read'
import type { ProgramDocument } from '../types'
import {
  buildHandoffEventRows,
  buildHandoffMapSvg,
  chapterSectionLabel,
  HANDOFF_MAP_SVG_HEIGHT,
  HANDOFF_MAP_SVG_WIDTH,
  HANDOFF_PRINT,
  handoffPdfFilename,
  type CoachHandoffOptions,
  type HandoffEventRow,
} from './coachHandoffSheet'
import {
  HANDOFF_FOOTER_WORDMARK_H_MM,
  HANDOFF_HEADER_WORDMARK_H_MM,
  handoffWordmarkWidthMm,
  loadHandoffWordmarkImage,
  type HandoffWordmarkImage,
} from './handoffBrand'
import { setFill, setStroke, setText } from './pdfColor'

/** Landscape A4 mm. */
const PAGE_W = 297
const PAGE_H = 210
const MARGIN = 10
const HEADER_H = 14
const FOOTER_H = 8
const HEADER_TO_MAP_GAP = 5
const MAP_TOP = MARGIN + HEADER_H + HEADER_TO_MAP_GAP
const MAP_BOTTOM = PAGE_H - MARGIN - FOOTER_H

function drawHeader(
  doc: jsPDF,
  athleteLabel: string,
  programTitle: string,
  subtitle: string,
  wordmark: HandoffWordmarkImage,
) {
  setFill(doc, HANDOFF_PRINT.accent)
  doc.rect(0, 0, PAGE_W, 2.2, 'F')

  const logoH = HANDOFF_HEADER_WORDMARK_H_MM
  const logoW = handoffWordmarkWidthMm(logoH)
  doc.addImage(wordmark.dataUrl, wordmark.format, MARGIN, MARGIN + 0.8, logoW, logoH)

  setText(doc, HANDOFF_PRINT.ink)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`${athleteLabel}  |  ${programTitle}  |  ${subtitle}`, MARGIN, MARGIN + HEADER_H - 1.5)

  setStroke(doc, HANDOFF_PRINT.accent)
  doc.setLineWidth(0.5)
  doc.line(MARGIN, MARGIN + HEADER_H, PAGE_W - MARGIN, MARGIN + HEADER_H)
}

function drawFooter(
  doc: jsPDF,
  athleteLabel: string,
  pageNumber: number,
  totalPages: number,
  wordmark: HandoffWordmarkImage,
) {
  const footerY = PAGE_H - MARGIN + 1
  const logoH = HANDOFF_FOOTER_WORDMARK_H_MM
  const logoW = handoffWordmarkWidthMm(logoH)
  doc.addImage(wordmark.dataUrl, wordmark.format, MARGIN, footerY - logoH + 0.6, logoW, logoH)

  setText(doc, HANDOFF_PRINT.edge)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.text(`|  ${athleteLabel}`, MARGIN + logoW + 2, footerY)
  doc.text(`${pageNumber} / ${totalPages}`, PAGE_W - MARGIN, footerY, { align: 'right' })
}

/** Fit the map SVG into the available area below the header, preserving aspect, centered. */
function computeMapEmbed(): { x: number; y: number; w: number; h: number } {
  const availW = PAGE_W - 2 * MARGIN
  const availH = MAP_BOTTOM - MAP_TOP
  const aspect = HANDOFF_MAP_SVG_WIDTH / HANDOFF_MAP_SVG_HEIGHT

  let w = availW
  let h = w / aspect
  if (h > availH) {
    h = availH
    w = h * aspect
  }

  return {
    x: MARGIN + (availW - w) / 2,
    y: MAP_TOP + (availH - h) / 2,
    w,
    h,
  }
}

/**
 * Appendix (page 2+) — a flat sequence table, no diagram. Reflows chapter groups + rows
 * into N side-by-side columns, wrapping into further landscape pages if the program is
 * long enough not to fit in one. Independent of the mature per-chapter pane layout in
 * coachHandoffPdf.ts (different geometry: whole program, no rink pane per group).
 */
export const APPENDIX_COLUMNS = 3
const APPENDIX_COL_GAP = 6
export const APPENDIX_COL_W = (PAGE_W - 2 * MARGIN - (APPENDIX_COLUMNS - 1) * APPENDIX_COL_GAP) / APPENDIX_COLUMNS
export const APPENDIX_TOP = MARGIN + HEADER_H + HEADER_TO_MAP_GAP
export const APPENDIX_BOTTOM = PAGE_H - MARGIN - FOOTER_H

const APPENDIX_FONT_SIZE_PT = 8
const APPENDIX_MIN_ROW_MM = 4.5
const APPENDIX_LINE_MM = 3.6
const APPENDIX_CHAPTER_HEADER_H = 5.5
const APPENDIX_COL_NUM_W = 6
const APPENDIX_COL_TIME_W = 12
const APPENDIX_ELEMENT_COL_W = APPENDIX_COL_W - APPENDIX_COL_NUM_W - APPENDIX_COL_TIME_W - 2

export type AppendixUnit =
  | { kind: 'chapterHeader'; label: string; h: number }
  | { kind: 'row'; row: HandoffEventRow; lines: string[]; h: number }

export function buildAppendixUnits(doc: ProgramDocument): AppendixUnit[] {
  const measureDoc = new jsPDF({ unit: 'mm', format: 'a4' })
  measureDoc.setFont('helvetica', 'normal')
  measureDoc.setFontSize(APPENDIX_FONT_SIZE_PT)

  const orderIndex = buildSequenceOrderIndex(doc)
  const { chapters, unchaptered } = getChapterizedSequence(doc)
  const units: AppendixUnit[] = []

  const pushGroup = (label: string | null, rows: HandoffEventRow[]) => {
    if (!rows.length) return
    if (label) units.push({ kind: 'chapterHeader', label, h: APPENDIX_CHAPTER_HEADER_H })
    for (const row of rows) {
      const lines = measureDoc.splitTextToSize(row.code, APPENDIX_ELEMENT_COL_W) as string[]
      const h = Math.max(APPENDIX_MIN_ROW_MM, lines.length * APPENDIX_LINE_MM)
      units.push({ kind: 'row', row, lines, h })
    }
  }

  for (const bucket of chapters) {
    pushGroup(chapterSectionLabel(bucket.chapter), buildHandoffEventRows(bucket.events, orderIndex))
  }
  pushGroup(chapters.length ? 'Unchaptered' : null, buildHandoffEventRows(unchaptered, orderIndex))

  return units
}

export interface AppendixColumnPlacement {
  unit: AppendixUnit
  x: number
  y: number
}

export interface AppendixPageLayout {
  placements: AppendixColumnPlacement[]
}

export function layoutAppendixPages(units: AppendixUnit[]): AppendixPageLayout[] {
  const availH = APPENDIX_BOTTOM - APPENDIX_TOP
  const pages: AppendixPageLayout[] = []
  let page: AppendixColumnPlacement[] = []
  let col = 0
  let cursorY = APPENDIX_TOP

  const colX = () => MARGIN + col * (APPENDIX_COL_W + APPENDIX_COL_GAP)
  const nextColumn = () => {
    col += 1
    cursorY = APPENDIX_TOP
    if (col >= APPENDIX_COLUMNS) {
      pages.push({ placements: page })
      page = []
      col = 0
    }
  }

  for (let i = 0; i < units.length; i++) {
    const unit = units[i]
    // Don't strand a chapter header alone at the bottom of a column — carry it (and the
    // row that follows) into the next column together.
    const isOrphanHeader = unit.kind === 'chapterHeader' && units[i + 1]?.kind === 'row'
    const minNeeded = isOrphanHeader ? unit.h + (units[i + 1] as AppendixUnit).h : unit.h

    if (cursorY + minNeeded > APPENDIX_TOP + availH) {
      nextColumn()
    }

    page.push({ unit, x: colX(), y: cursorY })
    cursorY += unit.h
  }

  if (page.length) pages.push({ placements: page })
  return pages
}

function drawAppendixChapterHeader(doc: jsPDF, label: string, x: number, y: number) {
  setFill(doc, HANDOFF_PRINT.accentLight)
  doc.roundedRect(x, y, APPENDIX_COL_W, APPENDIX_CHAPTER_HEADER_H, 1.5, 1.5, 'F')
  setText(doc, HANDOFF_PRINT.accent)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text(label, x + 2, y + APPENDIX_CHAPTER_HEADER_H * 0.68)
}

function drawAppendixRow(doc: jsPDF, row: HandoffEventRow, lines: string[], x: number, y: number, h: number) {
  const textY = y + APPENDIX_LINE_MM * 0.85
  const numX = x + APPENDIX_COL_NUM_W / 2
  const timeX = x + APPENDIX_COL_NUM_W
  const elementX = x + APPENDIX_COL_NUM_W + APPENDIX_COL_TIME_W

  setText(doc, HANDOFF_PRINT.ink)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(APPENDIX_FONT_SIZE_PT)
  doc.text(String(row.index), numX, textY, { align: 'center' })
  setText(doc, HANDOFF_PRINT.edge)
  doc.text(row.timeLabel, timeX, textY)
  setText(doc, HANDOFF_PRINT.ink)
  doc.text(lines, elementX, textY, {
    lineHeightFactor: APPENDIX_LINE_MM / (APPENDIX_FONT_SIZE_PT * 0.35),
  })

  setStroke(doc, HANDOFF_PRINT.tableBorder)
  doc.setLineWidth(0.15)
  doc.line(x, y + h, x + APPENDIX_COL_W, y + h)
}

function drawAppendixPage(doc: jsPDF, page: AppendixPageLayout) {
  for (const { unit, x, y } of page.placements) {
    if (unit.kind === 'chapterHeader') {
      drawAppendixChapterHeader(doc, unit.label, x, y)
    } else {
      drawAppendixRow(doc, unit.row, unit.lines, x, y, unit.h)
    }
  }
}

export async function buildCoachHandoffOverviewPdfBlob(
  doc: ProgramDocument,
  options: CoachHandoffOptions,
): Promise<Blob> {
  const { svg2pdf } = await import('svg2pdf.js')
  const wordmark = await loadHandoffWordmarkImage()

  const orderIndex = buildSequenceOrderIndex(doc)
  const map = buildHandoffMapSvg(doc.events, options, orderIndex)
  const appendixPages = layoutAppendixPages(buildAppendixUnits(doc))

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const totalPages = 1 + appendixPages.length

  const athleteLabel = options.athleteLabel?.trim() || 'Athlete'
  const programTitle = getProgramTitle(doc)

  setFill(pdf, HANDOFF_PRINT.pageBg)
  pdf.rect(0, 0, PAGE_W, PAGE_H, 'F')
  drawHeader(pdf, athleteLabel, programTitle, 'Overview', wordmark)

  const embed = computeMapEmbed()
  setStroke(pdf, HANDOFF_PRINT.tableBorder)
  pdf.setLineWidth(0.3)
  pdf.roundedRect(embed.x - 1, embed.y - 1, embed.w + 2, embed.h + 2, 2, 2, 'S')

  const parser = new DOMParser()
  const svgDoc = parser.parseFromString(map.svg, 'image/svg+xml')
  await svg2pdf(svgDoc.documentElement, pdf, {
    x: embed.x,
    y: embed.y,
    width: embed.w,
    height: embed.h,
  })

  drawFooter(pdf, athleteLabel, 1, totalPages, wordmark)

  for (let i = 0; i < appendixPages.length; i++) {
    pdf.addPage()
    setFill(pdf, HANDOFF_PRINT.pageBg)
    pdf.rect(0, 0, PAGE_W, PAGE_H, 'F')
    drawHeader(pdf, athleteLabel, programTitle, 'Technical appendix', wordmark)
    drawAppendixPage(pdf, appendixPages[i])
    drawFooter(pdf, athleteLabel, i + 2, totalPages, wordmark)
  }

  return pdf.output('blob')
}

export function handoffOverviewPdfFilename(doc: ProgramDocument): string {
  return handoffPdfFilename(getProgramTitle(doc)).replace('-handoff.pdf', '-overview.pdf')
}
