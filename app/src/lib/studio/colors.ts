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
  ruler: { label: 'Time', color: ACCENTS.slate, clip: 'rgba(100, 109, 120, 0.22)' },
  elements: { label: 'Elements', color: PALETTE[400], clip: 'rgba(118, 159, 205, 0.42)' },
  paths: { label: 'Paths', color: PALETTE[400], clip: 'rgba(118, 159, 205, 0.22)' },
  steps: { label: 'Steps', color: ACCENTS.sage, clip: 'rgba(191, 204, 118, 0.45)' },
  music: { label: 'Music & phrases', color: ACCENTS.slate, clip: 'rgba(100, 109, 120, 0.32)' },
  expression: { label: 'Notes', color: ACCENTS.coral, clip: 'rgba(204, 88, 74, 0.38)' },
  theatrical: { label: 'Theatrical', color: ACCENTS.forest, clip: 'rgba(1, 64, 58, 0.35)' },
  chapters: { label: 'Chapters', color: '#5a6b8a', clip: 'rgba(90, 107, 138, 0.38)' },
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

export function strokeForProgress(index: number, total: number): string {
  return fillForProgress(index, total)
}

export function formatTimelineSec(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}
