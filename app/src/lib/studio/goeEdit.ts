import { formatDecimal } from './formatNumber'
import { snapDecimal } from './decimalStep'

export const GOE_MIN = -5
export const GOE_MAX = 5
export const GOE_STEP = 0.25

export function snapGoe(value: number): number {
  return snapDecimal(value, GOE_STEP, GOE_MIN, GOE_MAX)
}

export function formatGoeSigned(value: number): string {
  const v = snapGoe(value)
  const prefix = v > 0 ? '+' : ''
  return `${prefix}${formatDecimal(v)}`
}
