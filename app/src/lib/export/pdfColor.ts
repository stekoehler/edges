/** Shared jsPDF color helpers — used by every handoff PDF layout variant. */

import type { jsPDF } from 'jspdf'

export function hexRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ]
}

export function setFill(doc: jsPDF, hex: string) {
  const [r, g, b] = hexRgb(hex)
  doc.setFillColor(r, g, b)
}

export function setStroke(doc: jsPDF, hex: string) {
  const [r, g, b] = hexRgb(hex)
  doc.setDrawColor(r, g, b)
}

export function setText(doc: jsPDF, hex: string) {
  const [r, g, b] = hexRgb(hex)
  doc.setTextColor(r, g, b)
}
