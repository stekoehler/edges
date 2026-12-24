/** Shared success-rate helpers for roster entries. */

import type { RosterEntry } from '../types-athlete'

export const DEFAULT_SUCCESS_RATE = 0.75

export function entrySuccessRate(e: RosterEntry | undefined): number | undefined {
  if (!e) return undefined
  return e.successRate ?? e.landRate
}

/** A rate the coach typed. Marked so a scoresheet import leaves the entry alone. */
export function withSuccessRate(e: RosterEntry, successRate: number): RosterEntry {
  const { landRate: _legacy, ...rest } = e
  return { ...rest, successRate, enabled: true, manualOverride: true }
}

export function formatSuccessRate(rate: number | undefined): string {
  if (rate == null) return ''
  return `${Math.round(rate * 100)}%`
}

export function clampSuccessRateFraction(rate: number): number {
  return Math.max(0.05, Math.min(1, rate))
}

export function clampSuccessRatePercent(pct: number): number {
  if (!Number.isFinite(pct)) return DEFAULT_SUCCESS_RATE
  return clampSuccessRateFraction(pct / 100)
}

export function resolveDefaultSuccessRate(planning?: { defaultSuccessRate?: number }): number {
  const n = planning?.defaultSuccessRate
  if (n == null || !Number.isFinite(n)) return DEFAULT_SUCCESS_RATE
  return Math.max(0.05, Math.min(1, n))
}
