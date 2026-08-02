/**
 * Coach handoff — overview layout (EXPORT_PROJECTIONS v1, experimental variant).
 * One landscape page, one full-program rink map — no per-chapter tables (that's a
 * separate appendix page, not built yet). A configuration choice alongside the mature
 * per-chapter layout in coachHandoffPdf.ts, not a replacement for it.
 */

import { jsPDF } from 'jspdf'
import { buildSequenceOrderIndex, getProgramTitle } from '../document/read'
import type { ProgramDocument } from '../types'
import {
  buildHandoffMapSvg,
  HANDOFF_MAP_SVG_HEIGHT,
  HANDOFF_MAP_SVG_WIDTH,
  HANDOFF_PRINT,
  handoffPdfFilename,
  type CoachHandoffOptions,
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

function drawHeader(doc: jsPDF, athleteLabel: string, programTitle: string, wordmark: HandoffWordmarkImage) {
  setFill(doc, HANDOFF_PRINT.accent)
  doc.rect(0, 0, PAGE_W, 2.2, 'F')

  const logoH = HANDOFF_HEADER_WORDMARK_H_MM
  const logoW = handoffWordmarkWidthMm(logoH)
  doc.addImage(wordmark.dataUrl, wordmark.format, MARGIN, MARGIN + 0.8, logoW, logoH)

  setText(doc, HANDOFF_PRINT.ink)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`${athleteLabel}  |  ${programTitle}  |  Overview`, MARGIN, MARGIN + HEADER_H - 1.5)

  setStroke(doc, HANDOFF_PRINT.accent)
  doc.setLineWidth(0.5)
  doc.line(MARGIN, MARGIN + HEADER_H, PAGE_W - MARGIN, MARGIN + HEADER_H)
}

function drawFooter(doc: jsPDF, athleteLabel: string, wordmark: HandoffWordmarkImage) {
  const footerY = PAGE_H - MARGIN + 1
  const logoH = HANDOFF_FOOTER_WORDMARK_H_MM
  const logoW = handoffWordmarkWidthMm(logoH)
  doc.addImage(wordmark.dataUrl, wordmark.format, MARGIN, footerY - logoH + 0.6, logoW, logoH)

  setText(doc, HANDOFF_PRINT.edge)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.text(`|  ${athleteLabel}`, MARGIN + logoW + 2, footerY)
  doc.text('1 / 1', PAGE_W - MARGIN, footerY, { align: 'right' })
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

export async function buildCoachHandoffOverviewPdfBlob(
  doc: ProgramDocument,
  options: CoachHandoffOptions,
): Promise<Blob> {
  const { svg2pdf } = await import('svg2pdf.js')
  const wordmark = await loadHandoffWordmarkImage()

  const orderIndex = buildSequenceOrderIndex(doc)
  const map = buildHandoffMapSvg(doc.events, options, orderIndex)

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

  setFill(pdf, HANDOFF_PRINT.pageBg)
  pdf.rect(0, 0, PAGE_W, PAGE_H, 'F')

  const athleteLabel = options.athleteLabel?.trim() || 'Athlete'
  const programTitle = getProgramTitle(doc)
  drawHeader(pdf, athleteLabel, programTitle, wordmark)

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

  drawFooter(pdf, athleteLabel, wordmark)

  return pdf.output('blob')
}

export function handoffOverviewPdfFilename(doc: ProgramDocument): string {
  return handoffPdfFilename(getProgramTitle(doc)).replace('-handoff.pdf', '-overview.pdf')
}
