/**
 * Coach handoff PDF branding — ink wordmark on white paper.
 */

export const HANDOFF_WORDMARK_INK_PATH = '/brand/edges-wordmark-ink.png'
/** Source aspect ratio (1000×280 tight crop). */
export const HANDOFF_WORDMARK_ASPECT = 1000 / 280

export const HANDOFF_HEADER_WORDMARK_H_MM = 7
export const HANDOFF_FOOTER_WORDMARK_H_MM = 3.5

export type HandoffWordmarkImage = {
  dataUrl: string
  format: 'PNG'
}

export function handoffWordmarkWidthMm(heightMm: number): number {
  return heightMm * HANDOFF_WORDMARK_ASPECT
}

export async function loadHandoffWordmarkImage(): Promise<HandoffWordmarkImage> {
  const dataUrl = await loadPngDataUrl(HANDOFF_WORDMARK_INK_PATH)
  return { dataUrl, format: 'PNG' }
}

async function loadPngDataUrl(webPath: string): Promise<string> {
  if (typeof fetch !== 'undefined') {
    const res = await fetch(webPath)
    if (!res.ok) {
      throw new Error(`Failed to load handoff wordmark (${res.status}): ${webPath}`)
    }
    const blob = await res.blob()
    return await blobToDataUrl(blob)
  }

  const { readFileSync } = await import('node:fs')
  const { resolve, dirname } = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const filePath = resolve(dirname(fileURLToPath(import.meta.url)), '../../../public/brand/edges-wordmark-ink.png')
  const buf = readFileSync(filePath)
  return `data:image/png;base64,${buf.toString('base64')}`
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read wordmark blob'))
    reader.readAsDataURL(blob)
  })
}
