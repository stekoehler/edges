/** Studio palette + track lane colors (data-facing; mirrors CSS tokens). */

export const PALETTE = {
  100: '#f7fbfc',
  200: '#d6e6f2',
  300: '#b9d7ea',
  400: '#769fcd',
} as const

export const ACCENTS = {
  sage: '#bfcc76',
  coral: '#cc584a',
  slate: '#646d78',
  forest: '#01403a',
  teal: '#04bfad',
} as const

export const TRACK_LANES = {
  ruler: { label: 'Time', color: '#4a6278', clip: 'rgba(74, 98, 120, 0.3)' },
  elements: { label: 'Elements', color: '#3d7dd6', clip: 'rgba(61, 125, 214, 0.78)' },
  steps: { label: 'Movement', color: '#7fa318', clip: 'rgba(127, 163, 24, 0.82)' },
  music: { label: 'Music', color: '#5c6b7a', clip: 'rgba(92, 107, 122, 0.58)' },
  expression: { label: 'Notes', color: '#e85d4a', clip: 'rgba(232, 93, 74, 0.75)' },
  theatrical: { label: 'Expression', color: '#028a7d', clip: 'rgba(4, 191, 173, 0.68)' },
  chapters: { label: 'Chapters', color: '#6b5b95', clip: 'rgba(107, 91, 149, 0.58)' },
} as const

/** Solid fills — light early in program → dark late (no in-glyph gradient). */
export const PROGRESS_FILLS = [
  '#eef6fc',
  '#d6e6f2',
  '#b9d7ea',
  '#9bb8d4',
  '#769fcd',
  '#646d78',
  '#4a6278',
  '#2e4a63',
] as const

export function fillForProgress(index: number, total: number): string {
  if (total <= 1) return PROGRESS_FILLS[PROGRESS_FILLS.length - 1]
  const slot = Math.round((index / (total - 1)) * (PROGRESS_FILLS.length - 1))
  return PROGRESS_FILLS[Math.min(Math.max(slot, 0), PROGRESS_FILLS.length - 1)]
}

const LIGHT_PROGRESS_RING = new Set<string>([PROGRESS_FILLS[0], PROGRESS_FILLS[1], PROGRESS_FILLS[2]])

/** Ring stroke on unicode badges — early progress fills are too pale on white. */
export function ringColorForProgress(index: number, total: number): string {
  const fill = fillForProgress(index, total)
  return LIGHT_PROGRESS_RING.has(fill) ? ACCENTS.slate : fill
}

export function strokeForProgress(index: number, total: number): string {
  return fillForProgress(index, total)
}

export function formatTimelineSec(sec: number, fractionDigits = 0): string {
  const m = Math.floor(sec / 60)
  const rem = sec - m * 60
  if (fractionDigits <= 0) {
    return `${m}:${Math.floor(rem).toString().padStart(2, '0')}`
  }
  const fixed = rem.toFixed(fractionDigits)
  const [whole, frac = ''] = fixed.split('.')
  return frac ? `${m}:${whole.padStart(2, '0')}.${frac}` : `${m}:${whole.padStart(2, '0')}`
}
