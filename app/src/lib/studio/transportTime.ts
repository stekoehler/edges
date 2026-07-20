/** Tabular transport timecode — minutes, seconds, one decimal. */

import { parseDecimalInput } from './formatNumber'

export function formatTransportTime(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  const d = Math.floor((sec % 1) * 10)
  return `${m}:${s.toString().padStart(2, '0')}.${d}`
}

/** Timeline chapter/time fields — `M:SS.cc` (two decimal seconds). */
export function formatTimecodeSec(sec: number): string {
  const m = Math.floor(sec / 60)
  const rem = Math.max(0, sec - m * 60)
  const whole = Math.floor(rem)
  const cents = Math.round((rem - whole) * 100)
  if (cents >= 100) {
    return formatTimecodeSec(m * 60 + whole + 1)
  }
  return `${m}:${whole.toString().padStart(2, '0')}.${cents.toString().padStart(2, '0')}`
}

/** Parse `M:SS`, `M:SS.c`, `M:SS.cc`, or plain decimal seconds. */
export function parseTimecodeSec(raw: string): number | null {
  const s = raw.trim()
  if (!s) return null

  const colon = s.match(/^(\d+)\s*:\s*(\d{1,2})(?:\s*([.:])\s*(\d{1,2}))?$/)
  if (colon) {
    const mins = Number(colon[1])
    const secs = Number(colon[2])
    if (!Number.isFinite(mins) || !Number.isFinite(secs) || secs >= 60) return null
    let frac = 0
    if (colon[4] != null) {
      const n = Number(colon[4])
      if (!Number.isFinite(n)) return null
      frac = n / (colon[4].length === 1 ? 10 : 100)
    }
    return mins * 60 + secs + frac
  }

  return parseDecimalInput(s)
}
