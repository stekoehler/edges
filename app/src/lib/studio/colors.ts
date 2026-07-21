/** Studio palette + track lane colors — generated from anchors.default.json via theme:build. */

import { ACCENTS, PROGRESS_FILLS } from '../../generated/theme'
import { contrastRatio } from '../theme/oklch'

export { PALETTE, ACCENTS, TRACK_LANES, PROGRESS_FILLS } from '../../generated/theme'

export function fillForProgress(index: number, total: number): string {
  if (total <= 1) return PROGRESS_FILLS[PROGRESS_FILLS.length - 1]
  const slot = Math.round((index / (total - 1)) * (PROGRESS_FILLS.length - 1))
  return PROGRESS_FILLS[Math.min(Math.max(slot, 0), PROGRESS_FILLS.length - 1)]
}

/** Ring stroke on unicode badges — contrast-aware for light or dark ice fills. */
export function ringColorForProgress(index: number, total: number): string {
  const fill = fillForProgress(index, total)
  const iceSurface = PROGRESS_FILLS[0]
  const ringOnIce = contrastRatio(fill, iceSurface)
  const ringOnSlate = contrastRatio(ACCENTS.slate, fill)
  if (ringOnIce < 3 || ringOnSlate < 3) return ACCENTS.slate
  return fill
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
