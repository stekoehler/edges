/** Expected-value tiers for optimizer proposals — read-only. */

import type { ProgramDocument } from '../types'
import type { Estimate, RosterEntry } from '../types-athlete'
import { elementValue, elementValueForTables } from './score'
import { resolveElementsCatalogue, indexCatalogue } from '../data/registry'

export type EvTier = 'outcome-distribution' | 'land-rate' | 'base-only'
export type EstimateConfidence =
  | 'assumption'
  | 'single-sample'
  | 'multi-sample'
  | 'multi-sample-stale'

const CONFIDENCE_RANK: Record<EstimateConfidence, number> = {
  assumption: 0,
  'single-sample': 1,
  'multi-sample-stale': 2,
  'multi-sample': 3,
}

const FALL_DEDUCTION_SP = 1.0

function stripJumpSigns(code: string): string {
  let c = code
  for (const s of ['<<', '<', 'e', '!', 'q']) {
    c = c.replaceAll(s, '')
  }
  return c
}

function estimateFields(raw: number | Estimate | undefined): [number, EstimateConfidence] {
  if (raw == null) return [0, 'assumption']
  if (typeof raw === 'number') return [raw, 'assumption']
  const conf = raw.confidence ?? 'assumption'
  return [raw.value ?? 0, conf in CONFIDENCE_RANK ? conf : 'assumption']
}

function worstConfidence(confs: EstimateConfidence[]): EstimateConfidence {
  if (!confs.length) return 'assumption'
  return confs.reduce((a, b) =>
    CONFIDENCE_RANK[a] <= CONFIDENCE_RANK[b] ? a : b,
  )
}

function outcomeValues(code: string, doc: ProgramDocument): Record<string, number> {
  const cat = resolveElementsCatalogue(doc)
  if (!cat) {
    const base = elementValue(code, doc) ?? 0
    return { clean: base, quarter: base, under: base, downgrade: base, fall: base - FALL_DEDUCTION_SP }
  }
  const tables = indexCatalogue(cat)

  if (code.includes('+')) {
    const parts = code.split('+')
    const clean = elementValueForTables(code, tables)
    const under = elementValueForTables(
      parts.map((p) => (p.endsWith('<') ? p : `${p}<`)).join('+'),
      tables,
    )
    const down = elementValueForTables(
      parts.map((p) => (p.endsWith('<<') ? p : `${p}<<`)).join('+'),
      tables,
    )
    return {
      clean,
      quarter: clean,
      under,
      downgrade: down,
      fall: Math.max(down, under) - FALL_DEDUCTION_SP,
    }
  }

  const base = stripJumpSigns(code)
  const vClean = elementValueForTables(base, tables)
  const vQ = elementValueForTables(`${base}q`, tables)
  const vUnder = elementValueForTables(`${base}<`, tables)
  const vDown = elementValueForTables(`${base}<<`, tables)
  const degraded = vDown > 0 ? vDown : vUnder
  return {
    clean: vClean,
    quarter: vQ,
    under: vUnder,
    downgrade: vDown,
    fall: degraded - FALL_DEDUCTION_SP,
  }
}

function normalizeProbs(probs: Record<string, number>): Record<string, number> {
  const total = Object.values(probs).reduce((s, v) => s + v, 0)
  if (total <= 0) {
    const keys = Object.keys(probs)
    const n = keys.length || 1
    return Object.fromEntries(keys.map((k) => [k, 1 / n]))
  }
  return Object.fromEntries(Object.entries(probs).map(([k, v]) => [k, v / total]))
}

export function rosterEntryForCode(
  profile: { roster: { jumps: RosterEntry[]; spins: RosterEntry[]; steps: RosterEntry[] } },
  code: string,
): RosterEntry | undefined {
  for (const pool of [profile.roster.jumps, profile.roster.spins, profile.roster.steps]) {
    const hit = pool.find((e) => e.code === code)
    if (hit) return hit
  }
  return undefined
}

/** Combo land rate = product of single-jump rates when each leg is in roster. */
export function synthesizedComboLandRate(
  code: string,
  profile: { roster: { jumps: RosterEntry[]; spins: RosterEntry[]; steps: RosterEntry[] } },
): number | undefined {
  if (!code.includes('+')) return undefined
  const parts = code.split('+').map((s) => s.trim())
  const rates: number[] = []
  for (const part of parts) {
    const entry = rosterEntryForCode(profile, part)
    const rate = entry?.successRate ?? entry?.landRate
    if (rate == null) return undefined
    rates.push(rate)
  }
  return rates.reduce((acc, r) => acc * r, 1)
}

export function elementEv(
  code: string,
  entry: RosterEntry | undefined,
  doc: ProgramDocument,
  profile?: { roster: { jumps: RosterEntry[]; spins: RosterEntry[]; steps: RosterEntry[] } },
): { ev: number; confidence: EstimateConfidence; evTier: EvTier } {
  const base = elementValue(code, doc) ?? 0
  const dist = entry?.outcomeDistribution

  if (dist) {
    const values = outcomeValues(code, doc)
    const probs: Record<string, number> = {}
    const confs: EstimateConfidence[] = []
    for (const key of ['clean', 'quarter', 'under', 'downgrade', 'fall'] as const) {
      const raw = dist[key]
      if (raw == null) continue
      const [p, conf] = estimateFields(raw)
      probs[key] = p
      confs.push(conf)
    }
    if (Object.keys(probs).length) {
      const normed = normalizeProbs(probs)
      const ev = Object.entries(normed).reduce(
        (sum, [k, p]) => sum + p * (values[k] ?? base),
        0,
      )
      return {
        ev: Math.round(ev * 10000) / 10000,
        confidence: worstConfidence(confs),
        evTier: 'outcome-distribution',
      }
    }
  }

  const rate = entry?.successRate ?? entry?.landRate
  if (rate != null) {
    return {
      ev: Math.round(base * rate * 100) / 100,
      confidence: 'assumption',
      evTier: 'land-rate',
    }
  }

  const comboRate = profile ? synthesizedComboLandRate(code, profile) : undefined
  if (comboRate != null) {
    return {
      ev: Math.round(base * comboRate * 100) / 100,
      confidence: 'assumption',
      evTier: 'land-rate',
    }
  }

  return {
    ev: Math.round(base * 100) / 100,
    confidence: 'assumption',
    evTier: 'base-only',
  }
}
