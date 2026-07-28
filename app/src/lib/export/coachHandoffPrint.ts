/** UI seam: download coach handoff PDF. */

import type { ProgramDocument } from '../types'
import {
  buildCoachHandoffSheet,
  handoffPdfFilename,
  type CoachHandoffOptions,
} from './coachHandoffSheet'
import { buildCoachHandoffPdfBlob, layoutHandoffSequence } from './coachHandoffPdf'

export type CoachHandoffPrintOptions = CoachHandoffOptions

export async function downloadCoachHandoffPdf(
  doc: ProgramDocument,
  options: CoachHandoffPrintOptions,
): Promise<{ filename: string; bytes: number }> {
  const sheet = buildCoachHandoffSheet(doc, options)
  const layout = layoutHandoffSequence(sheet)
  const blob = await buildCoachHandoffPdfBlob(layout)
  const filename = handoffPdfFilename(layout.title)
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
  return { filename, bytes: blob.size }
}
