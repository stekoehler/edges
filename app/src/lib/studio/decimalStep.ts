/** Bounded decimal stepper math — shared by GOE, time fields, etc. */

function precisionForStep(step: number): number {
  if (!Number.isFinite(step) || step <= 0) return 2
  let p = 0
  let scaled = step
  while (Math.abs(scaled - Math.round(scaled)) > 1e-8 && p < 8) {
    scaled *= 10
    p++
  }
  return p
}

export function snapDecimal(
  value: number,
  step: number,
  min: number,
  max: number,
): number {
  const snapped = Math.round(value / step) * step
  const clamped = Math.min(max, Math.max(min, snapped))
  const factor = 10 ** precisionForStep(step)
  return Math.round(clamped * factor) / factor
}
