import type { CustomProfileRule, ProgramDocument } from '../../../types'
import { formatDecimal } from '../../../studio/formatNumber'
import { overlayFail, overlayOk } from '../findings'
import type { Finding } from '../../../types'

export function evaluateDurationTotal(doc: ProgramDocument, rule: CustomProfileRule): Finding[] {
  const target = rule.value
  if (target == null || !Number.isFinite(target)) {
    return [overlayFail('duration.total rule requires value (target seconds).')]
  }

  const grace = rule.graceSec ?? 0
  const duration = doc.music.durationSec
  const dLabel = formatDecimal(duration, 1)
  const tLabel = formatDurationLabel(target, grace)
  const label = rule.message ?? `Program duration ${tLabel}`

  const effect = rule.effect
  if (effect === 'exact') {
    if (Math.abs(duration - target) <= grace) {
      return [overlayOk(`${label} — ${dLabel}s within range.`)]
    }
    return [overlayFail(`${label} — ${dLabel}s outside ${tLabel}.`)]
  }
  if (effect === 'max') {
    const ceiling = target + grace
    if (duration <= ceiling) {
      return [overlayOk(`${label} — ${dLabel}s at or below ${formatDecimal(ceiling, 1)}s.`)]
    }
    return [overlayFail(`${label} — ${dLabel}s exceeds ${formatDecimal(ceiling, 1)}s.`)]
  }
  if (effect === 'min') {
    const floor = Math.max(0, target - grace)
    if (duration >= floor) {
      return [overlayOk(`${label} — ${dLabel}s at or above ${formatDecimal(floor, 1)}s.`)]
    }
    return [overlayFail(`${label} — ${dLabel}s below ${formatDecimal(floor, 1)}s.`)]
  }

  return [overlayFail(`duration.total does not support effect ${effect}.`)]
}

function formatDurationLabel(targetSec: number, graceSec: number): string {
  const m = Math.floor(targetSec / 60)
  const s = Math.round(targetSec % 60)
  const clock = `${m}:${String(s).padStart(2, '0')}`
  if (graceSec > 0) return `${clock} ±${graceSec}s`
  return `${clock}`
}
