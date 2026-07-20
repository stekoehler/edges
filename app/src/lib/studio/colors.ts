/** Studio palette + track lane colors — generated from anchors.default.json via theme:build. */

import { ACCENTS, PROGRESS_FILLS } from '../../generated/theme'

export { PALETTE, ACCENTS, TRACK_LANES, PROGRESS_FILLS } from '../../generated/theme'

const LIGHT_PROGRESS_RING = new Set<string>(['#eef6fc', '#d6e6f2', '#b9d7ea'])

export function fillForProgress(index: number, total: number): string {
  if (total <= 1) return PROGRESS_FILLS[PROGRESS_FILLS.length - 1]
  const slot = Math.round((index / (total - 1)) * (PROGRESS_FILLS.length - 1))
  return PROGRESS_FILLS[Math.min(Math.max(slot, 0), PROGRESS_FILLS.length - 1)]
}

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
