/**
 * PDF -> text lines. Deliberately thin — no parsing logic here, so the actual parsing
 * (`scoresheetParser.ts`) stays a pure function testable without a real PDF file.
 */
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

interface TextItemLike {
  str: string
  hasEOL: boolean
}

/** Reconstructs printed lines from a PDF page's text items using pdf.js's own EOL hints. */
function linesFromTextItems(items: TextItemLike[]): string[] {
  const lines: string[] = []
  let current = ''
  for (const item of items) {
    current += item.str
    if (item.hasEOL) {
      lines.push(current)
      current = ''
    } else if (item.str) {
      current += ' '
    }
  }
  if (current.trim()) lines.push(current)
  return lines
}

/** All text lines across every page of a PDF, in page order. */
export async function pdfBytesToLines(bytes: Uint8Array): Promise<string[]> {
  const doc = await pdfjsLib.getDocument({ data: bytes }).promise
  const lines: string[] = []
  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum)
    const content = await page.getTextContent()
    lines.push(...linesFromTextItems(content.items as TextItemLike[]))
  }
  return lines
}
