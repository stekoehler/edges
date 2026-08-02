/** UI seam: download coach handoff PDF. */

import type { ProgramDocument } from '../types'
import {
  buildCoachHandoffSheet,
  handoffPdfFilename,
  type CoachHandoffOptions,
} from './coachHandoffSheet'
import { buildCoachHandoffPdfBlob, layoutHandoffSequence } from './coachHandoffPdf'
import { buildCoachHandoffOverviewPdfBlob, handoffOverviewPdfFilename } from './coachHandoffOverviewPdf'

export type CoachHandoffPrintOptions = CoachHandoffOptions

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function downloadCoachHandoffPdf(
  doc: ProgramDocument,
  options: CoachHandoffPrintOptions,
): Promise<{ filename: string; bytes: number }> {
  const sheet = buildCoachHandoffSheet(doc, options)
  const layout = layoutHandoffSequence(sheet)
  const blob = await buildCoachHandoffPdfBlob(layout)
  const filename = handoffPdfFilename(layout.title)
  triggerDownload(blob, filename)
  return { filename, bytes: blob.size }
}

/**
 * Overview layout — one landscape page, one full-program map. Experimental alternative to
 * downloadCoachHandoffPdf's per-chapter layout, not a replacement for it; a config choice
 * in the UI (see ProgramMenu's "Overview layout" toggle).
 */
export async function downloadCoachHandoffOverviewPdf(
  doc: ProgramDocument,
  options: CoachHandoffPrintOptions,
): Promise<{ filename: string; bytes: number }> {
  const blob = await buildCoachHandoffOverviewPdfBlob(doc, options)
  const filename = handoffOverviewPdfFilename(doc)
  triggerDownload(blob, filename)
  return { filename, bytes: blob.size }
}
