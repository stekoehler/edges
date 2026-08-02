/**
 * Assemble coach handoff PDF (portrait A4, per-chapter sections: table left, rink right).
 */

import { jsPDF } from 'jspdf'
import {
  HANDOFF_MAP_SVG_HEIGHT,
  HANDOFF_MAP_SVG_WIDTH,
  HANDOFF_PRINT,
  type HandoffChapterSection,
  type HandoffEventRow,
  type HandoffMapBadge,
  type HandoffMapViewBox,
} from './coachHandoffSheet'
import type { CoachHandoffSheet } from './coachHandoffSheet'
import {
  HANDOFF_FOOTER_WORDMARK_H_MM,
  HANDOFF_HEADER_WORDMARK_H_MM,
  handoffWordmarkWidthMm,
  loadHandoffWordmarkImage,
  type HandoffWordmarkImage,
} from './handoffBrand'

/** Portrait A4 mm. */
const PAGE_W = 210
const PAGE_H = 297
const MARGIN = 10
const HEADER_H = 14
const GAP = 5
const FOOTER_H = 8
const HEADER_TO_SECTION_GAP = 4
const SECTION_TO_PANE_GAP = 4
const SECTION_BETWEEN_GAP = 6
const SECTION_HEADER_H = 7
const CONTINUED_LABEL_H = 5

const CONTENT_TOP_CONTINUED = MARGIN + 2
const CONTENT_BOTTOM = PAGE_H - MARGIN - FOOTER_H

/** Table left, rink right — narrow table for rink width. */
const TABLE_X = MARGIN
const TABLE_W = 55
const MAP_X = TABLE_X + TABLE_W + GAP
const MAP_W = PAGE_W - MARGIN - MAP_X
const PANE_W = TABLE_W + GAP + MAP_W

const TABLE_HEADER_MM = 6
const FONT_SIZE_PT = 8
const MIN_ROW_MM = 4.5
const LINE_MM = 3.6
/**
 * Every map renders at the full column width (MAP_W) — a short chapter used to get a squeezed,
 * narrower map because the pane only had to be as tall as its (short) table. Floor the pane
 * height at the map's natural full-width height instead, so the map is never the thing that
 * shrinks.
 */
const MIN_PANE_H = MAP_W / (HANDOFF_MAP_SVG_WIDTH / HANDOFF_MAP_SVG_HEIGHT)

const COL_NUM_CENTER = TABLE_X + 4
const COL_TIME = TABLE_X + 10
const COL_ELEMENT = TABLE_X + 22
const ELEMENT_COL_WIDTH_MM = TABLE_W - (COL_ELEMENT - TABLE_X) - 2

export interface MeasuredHandoffRow {
  row: HandoffEventRow
  heightMm: number
  lines: string[]
}

export interface LayoutedChapterBlock {
  sectionLabel: string
  showSectionHeader: boolean
  showContinuedLabel: boolean
  measuredRows: MeasuredHandoffRow[]
  mapSvg: string
  mapBadges: HandoffMapBadge[]
  mapViewBox: HandoffMapViewBox
  blockTop: number
  paneTop: number
  paneH: number
  tableH: number
  mapEmbed: { x: number; y: number; w: number; h: number }
  truncationNote: string | null
}

export interface LayoutedHandoffPage {
  athleteLabel: string
  programTitle: string
  showProgramHeader: boolean
  blocks: LayoutedChapterBlock[]
  pageNumber: number
  totalPages: number
}

export interface LayoutedHandoffSheet {
  title: string
  athleteLabel: string
  sections: HandoffChapterSection[]
  pages: LayoutedHandoffPage[]
}

const measureDoc = new jsPDF({ unit: 'mm', format: 'a4' })
measureDoc.setFont('helvetica', 'normal')

function hexRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ]
}

function setFill(doc: jsPDF, hex: string) {
  const [r, g, b] = hexRgb(hex)
  doc.setFillColor(r, g, b)
}

function setStroke(doc: jsPDF, hex: string) {
  const [r, g, b] = hexRgb(hex)
  doc.setDrawColor(r, g, b)
}

function setText(doc: jsPDF, hex: string) {
  const [r, g, b] = hexRgb(hex)
  doc.setTextColor(r, g, b)
}

function tableHeightForRows(measured: MeasuredHandoffRow[]): number {
  const body = measured.reduce((sum, m) => sum + m.heightMm, 0)
  return TABLE_HEADER_MM + body
}

export function measureRows(rows: HandoffEventRow[]): MeasuredHandoffRow[] {
  return measureRowsInternal(rows)
}

function measureRowsInternal(rows: HandoffEventRow[]): MeasuredHandoffRow[] {
  measureDoc.setFontSize(FONT_SIZE_PT)
  return rows.map((row) => {
    const lines = measureDoc.splitTextToSize(row.code, ELEMENT_COL_WIDTH_MM) as string[]
    const heightMm = Math.max(MIN_ROW_MM, lines.length * LINE_MM)
    return { row, heightMm, lines }
  })
}

function contentTopFirst(): number {
  return MARGIN + HEADER_H + HEADER_TO_SECTION_GAP
}

function blockOverhead(showSectionHeader: boolean, showContinuedLabel: boolean): number {
  let h = 0
  if (showSectionHeader) h += SECTION_HEADER_H + SECTION_TO_PANE_GAP
  if (showContinuedLabel) h += CONTINUED_LABEL_H + SECTION_TO_PANE_GAP
  return h
}

function computeMapEmbed(
  panelX: number,
  panelY: number,
  panelW: number,
  panelH: number,
  viewBox: HandoffMapViewBox,
): { x: number; y: number; w: number; h: number } {
  const pad = 1
  const availW = panelW - pad * 2
  const availH = panelH - pad * 2
  const viewAspect = viewBox.width / viewBox.height

  let embedW = availW
  let embedH = embedW / viewAspect
  if (embedH > availH) {
    embedH = availH
    embedW = embedH * viewAspect
  }

  return {
    x: panelX + pad + (availW - embedW) / 2,
    y: panelY + pad + (availH - embedH) / 2,
    w: embedW,
    h: embedH,
  }
}

interface SectionChunkDraft {
  section: HandoffChapterSection
  measuredRows: MeasuredHandoffRow[]
  showSectionHeader: boolean
  showContinuedLabel: boolean
  truncatedRemainder: number
  tableH: number
  paneH: number
}

function chunkSection(section: HandoffChapterSection, maxPaneH: number): SectionChunkDraft[] {
  const measured = measureRowsInternal(section.rows)
  const chunks: SectionChunkDraft[] = []
  let offset = 0
  let isFirstChunk = true

  while (offset < measured.length) {
    let chunk: MeasuredHandoffRow[] = []
    let chunkBodyH = 0

    while (offset + chunk.length < measured.length) {
      const next = measured[offset + chunk.length]
      const nextTableH = TABLE_HEADER_MM + chunkBodyH + next.heightMm
      const nextPaneH = Math.max(nextTableH, MIN_PANE_H)
      if (nextPaneH > maxPaneH) {
        if (chunk.length === 0) {
          chunk.push(next)
          chunkBodyH += next.heightMm
        }
        break
      }
      chunk.push(next)
      chunkBodyH += next.heightMm
    }

    if (!chunk.length && offset < measured.length) {
      chunk = [measured[offset]]
      chunkBodyH = chunk[0].heightMm
    }

    const tableH = tableHeightForRows(chunk)
    const paneH = Math.min(maxPaneH, Math.max(tableH, MIN_PANE_H))

    chunks.push({
      section,
      measuredRows: chunk,
      showSectionHeader: isFirstChunk,
      showContinuedLabel: !isFirstChunk,
      truncatedRemainder: section.rows.length - offset - chunk.length,
      tableH,
      paneH,
    })

    offset += chunk.length
    isFirstChunk = false
  }

  return chunks
}

function packChunksIntoPages(sheet: CoachHandoffSheet, allChunks: SectionChunkDraft[]): LayoutedHandoffPage[] {
  const pages: LayoutedHandoffPage[] = []
  let showProgramHeader = true
  let cursorY = contentTopFirst()
  let currentPage: LayoutedHandoffPage = {
    athleteLabel: sheet.athleteLabel,
    programTitle: sheet.title,
    showProgramHeader,
    blocks: [],
    pageNumber: 0,
    totalPages: 0,
  }

  const startNewPage = () => {
    if (currentPage.blocks.length) pages.push(currentPage)
    showProgramHeader = false
    cursorY = CONTENT_TOP_CONTINUED
    currentPage = {
      athleteLabel: sheet.athleteLabel,
      programTitle: sheet.title,
      showProgramHeader: false,
      blocks: [],
      pageNumber: 0,
      totalPages: 0,
    }
  }

  for (const draft of allChunks) {
    const overhead = blockOverhead(draft.showSectionHeader, draft.showContinuedLabel)
    const sectionGap = currentPage.blocks.length > 0 ? SECTION_BETWEEN_GAP : 0
    const blockHeight = overhead + draft.paneH

    if (cursorY + sectionGap + blockHeight > CONTENT_BOTTOM) {
      startNewPage()
    }

    const blockTop = cursorY + (currentPage.blocks.length > 0 ? SECTION_BETWEEN_GAP : 0)
    const paneTop = blockTop + overhead
    const mapEmbed = computeMapEmbed(MAP_X, paneTop, MAP_W, draft.paneH, draft.section.mapViewBox)

    currentPage.blocks.push({
      sectionLabel: draft.section.label,
      showSectionHeader: draft.showSectionHeader,
      showContinuedLabel: draft.showContinuedLabel,
      measuredRows: draft.measuredRows,
      mapSvg: draft.section.mapSvg,
      mapBadges: draft.section.mapBadges,
      mapViewBox: draft.section.mapViewBox,
      blockTop,
      paneTop,
      paneH: draft.paneH,
      tableH: draft.tableH,
      mapEmbed,
      truncationNote:
        draft.truncatedRemainder > 0
          ? `${draft.truncatedRemainder} more in this chapter — open .edges`
          : null,
    })

    cursorY = paneTop + draft.paneH
  }

  if (currentPage.blocks.length) pages.push(currentPage)

  const totalPages = pages.length
  for (let i = 0; i < pages.length; i++) {
    pages[i].pageNumber = i + 1
    pages[i].totalPages = totalPages
  }

  return pages
}

export function layoutHandoffSequence(sheet: CoachHandoffSheet): LayoutedHandoffSheet {
  const maxPaneOnFreshPage = CONTENT_BOTTOM - CONTENT_TOP_CONTINUED - SECTION_HEADER_H - SECTION_TO_PANE_GAP
  const allChunks: SectionChunkDraft[] = []

  for (const section of sheet.sections) {
    allChunks.push(...chunkSection(section, maxPaneOnFreshPage))
  }

  const pages = packChunksIntoPages(sheet, allChunks)
  return { ...sheet, pages }
}

function drawProgramHeader(
  doc: jsPDF,
  athleteLabel: string,
  programTitle: string,
  wordmark: HandoffWordmarkImage,
) {
  setFill(doc, HANDOFF_PRINT.accent)
  doc.rect(0, 0, PAGE_W, 2.2, 'F')

  const logoH = HANDOFF_HEADER_WORDMARK_H_MM
  const logoW = handoffWordmarkWidthMm(logoH)
  const logoY = MARGIN + 0.8
  doc.addImage(wordmark.dataUrl, wordmark.format, MARGIN, logoY, logoW, logoH)

  setText(doc, HANDOFF_PRINT.ink)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`${athleteLabel}  |  ${programTitle}`, MARGIN, MARGIN + HEADER_H - 1.5)

  setStroke(doc, HANDOFF_PRINT.accent)
  doc.setLineWidth(0.5)
  doc.line(MARGIN, MARGIN + HEADER_H, PAGE_W - MARGIN, MARGIN + HEADER_H)
}

function drawSectionHeader(doc: jsPDF, label: string, top: number) {
  setFill(doc, HANDOFF_PRINT.accentLight)
  doc.roundedRect(MARGIN, top, PAGE_W - 2 * MARGIN, SECTION_HEADER_H, 2, 2, 'F')
  setText(doc, HANDOFF_PRINT.accent)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.text(label, MARGIN + 3, top + SECTION_HEADER_H * 0.68)
}

function drawContinuedLabel(doc: jsPDF, sectionLabel: string, top: number) {
  setText(doc, HANDOFF_PRINT.edge)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(`${sectionLabel} (continued)`, MARGIN + 2, top + CONTINUED_LABEL_H * 0.65)
}

function drawLinkedPaneBorder(doc: jsPDF, paneTop: number, paneH: number) {
  setStroke(doc, HANDOFF_PRINT.tableBorder)
  doc.setLineWidth(0.3)
  doc.roundedRect(TABLE_X, paneTop, PANE_W, paneH, 2, 2, 'S')
}

function drawSequenceTable(doc: jsPDF, block: LayoutedChapterBlock) {
  const tableTop = block.paneTop
  const bodyTop = tableTop + TABLE_HEADER_MM
  const headerTextY = tableTop + TABLE_HEADER_MM * 0.68

  setFill(doc, HANDOFF_PRINT.tableHeader)
  setStroke(doc, HANDOFF_PRINT.tableBorder)
  doc.setLineWidth(0.25)
  doc.roundedRect(TABLE_X, tableTop, TABLE_W, TABLE_HEADER_MM, 2, 2, 'FD')

  setText(doc, HANDOFF_PRINT.ink)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(FONT_SIZE_PT)
  doc.text('#', COL_NUM_CENTER, headerTextY, { align: 'center' })
  doc.text('Time', COL_TIME, headerTextY)
  doc.text('Element', COL_ELEMENT, headerTextY)

  doc.setFont('helvetica', 'normal')
  let y = bodyTop

  for (let i = 0; i < block.measuredRows.length; i++) {
    const measured = block.measuredRows[i]
    const rowTop = y

    if (i % 2 === 1) {
      setFill(doc, HANDOFF_PRINT.tableStripe)
      doc.rect(TABLE_X, rowTop, TABLE_W, measured.heightMm, 'F')
    }

    const textY = rowTop + LINE_MM * 0.85
    setText(doc, HANDOFF_PRINT.ink)
    doc.setFontSize(FONT_SIZE_PT)
    doc.text(String(measured.row.index), COL_NUM_CENTER, textY, { align: 'center' })
    setText(doc, HANDOFF_PRINT.edge)
    doc.text(measured.row.timeLabel, COL_TIME, textY)
    setText(doc, HANDOFF_PRINT.ink)
    doc.text(measured.lines, COL_ELEMENT, textY, {
      lineHeightFactor: LINE_MM / (FONT_SIZE_PT * 0.35),
    })

    y += measured.heightMm
  }

  setStroke(doc, HANDOFF_PRINT.tableBorder)
  doc.setLineWidth(0.3)
  doc.roundedRect(TABLE_X, tableTop, TABLE_W, block.tableH, 2, 2, 'S')
}

function drawPageFooter(doc: jsPDF, page: LayoutedHandoffPage, wordmark: HandoffWordmarkImage) {
  const footerY = PAGE_H - MARGIN + 1
  const logoH = HANDOFF_FOOTER_WORDMARK_H_MM
  const logoW = handoffWordmarkWidthMm(logoH)
  const logoY = footerY - logoH + 0.6
  doc.addImage(wordmark.dataUrl, wordmark.format, MARGIN, logoY, logoW, logoH)

  setText(doc, HANDOFF_PRINT.edge)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.text(`|  ${page.athleteLabel}`, MARGIN + logoW + 2, footerY)

  const truncation = page.blocks.find((b) => b.truncationNote)?.truncationNote
  if (truncation) {
    doc.setFontSize(6.5)
    doc.text(truncation, MARGIN, footerY + 3.5)
  }

  doc.setFontSize(7)
  doc.text(`${page.pageNumber} / ${page.totalPages}`, PAGE_W - MARGIN, footerY, { align: 'right' })
}

export async function buildCoachHandoffPdfBlob(layout: LayoutedHandoffSheet): Promise<Blob> {
  const { svg2pdf } = await import('svg2pdf.js')
  const wordmark = await loadHandoffWordmarkImage()

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const parser = new DOMParser()

  for (let i = 0; i < layout.pages.length; i++) {
    const page = layout.pages[i]
    if (i > 0) doc.addPage()

    setFill(doc, HANDOFF_PRINT.pageBg)
    doc.rect(0, 0, PAGE_W, PAGE_H, 'F')

    if (page.showProgramHeader) {
      drawProgramHeader(doc, page.athleteLabel, page.programTitle, wordmark)
    }

    for (const block of page.blocks) {
      if (block.showSectionHeader) {
        drawSectionHeader(doc, block.sectionLabel, block.blockTop)
      }
      if (block.showContinuedLabel) {
        drawContinuedLabel(doc, block.sectionLabel, block.blockTop)
      }

      drawLinkedPaneBorder(doc, block.paneTop, block.paneH)
      drawSequenceTable(doc, block)

      const svgDoc = parser.parseFromString(block.mapSvg, 'image/svg+xml')
      await svg2pdf(svgDoc.documentElement, doc, {
        x: block.mapEmbed.x,
        y: block.mapEmbed.y,
        width: block.mapEmbed.w,
        height: block.mapEmbed.h,
      })
    }

    drawPageFooter(doc, page, wordmark)
  }

  return doc.output('blob')
}
