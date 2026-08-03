/** Expected-value tiers for optimizer proposals — read-only. */

import type { ProgramDocument } from '../types'
import type { Estimate, OutcomeDistribution, RosterEntry } from '../types-athlete'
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

/** Solo-jump outcome values — one element, so no per-leg question to begin with. */
function outcomeValues(code: string, doc: ProgramDocument): Record<string, number> {
  const cat = resolveElementsCatalogue(doc)
  if (!cat) {
    const base = elementValue(code, doc) ?? 0
    return { clean: base, quarter: base, under: base, downgrade: base, fall: base - FALL_DEDUCTION_SP }
  }
  const tables = indexCatalogue(cat)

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

const OUTCOME_KEYS = ['clean', 'quarter', 'under', 'downgrade', 'fall'] as const
type OutcomeKey = (typeof OUTCOME_KEYS)[number]

/** A rotation grade's code suffix — quarter is approximated as clean (rarely tracked
 *  separately at this level); fall has no suffix of its own, handled specially below. */
const ROTATION_GRADE_SUFFIX: Record<'clean' | 'quarter' | 'under' | 'downgrade', string> = {
  clean: '',
  quarter: '',
  under: '<',
  downgrade: '<<',
}

function legOutcomeProbs(
  dist: OutcomeDistribution,
): { probs: Record<string, number>; confs: EstimateConfidence[] } | null {
  const probs: Record<string, number> = {}
  const confs: EstimateConfidence[] = []
  for (const key of OUTCOME_KEYS) {
    const raw = dist[key]
    if (raw == null) continue
    const [p, conf] = estimateFields(raw)
    probs[key] = p
    confs.push(conf)
  }
  if (!Object.keys(probs).length) return null
  return { probs: normalizeProbs(probs), confs }
}

/**
 * Per-leg independent EV for a jump combination. Each leg draws its own clean/quarter/under/
 * downgrade/fall outcome from ITS OWN roster entry when the coach tracks one (e.g. separate
 * entries for "3Lz" and "3T"), falling back to the combo-level entry's distribution for any leg
 * that doesn't — never from one shared draw applied to every leg at once. A fall or
 * under-rotation on one leg no longer drags the other leg's grade down with it; mirrors how
 * synthesizedComboLandRate already treats each leg's success chance independently for the
 * simpler land-rate tier below.
 */
function comboExpectedValue(
  code: string,
  doc: ProgramDocument,
  entry: RosterEntry | undefined,
  profile: { roster: { jumps: RosterEntry[]; spins: RosterEntry[]; steps: RosterEntry[] } } | undefined,
): { ev: number; confidence: EstimateConfidence } | null {
  const parts = code.split('+').map((s) => s.trim())
  const legProbs: Record<string, number>[] = []
  const allConfs: EstimateConfidence[] = []

  for (const part of parts) {
    const legEntry = (profile && rosterEntryForCode(profile, part)) ?? entry
    const dist = legEntry?.outcomeDistribution
    const resolved = dist ? legOutcomeProbs(dist) : null
    if (!resolved) return null
    legProbs.push(resolved.probs)
    allConfs.push(...resolved.confs)
  }

  const cat = resolveElementsCatalogue(doc)
  if (!cat) {
    // No table access to price mixed-grade leg combinations — approximate with the clean value
    // minus each leg's own expected fall deduction, the closest we can get without tables.
    const base = elementValue(code, doc) ?? 0
    const expectedFalls = legProbs.reduce((sum, p) => sum + (p.fall ?? 0), 0)
    return { ev: base - expectedFalls * FALL_DEDUCTION_SP, confidence: worstConfidence(allConfs) }
  }
  const tables = indexCatalogue(cat)

  let ev = 0
  const legCount = parts.length
  const totalCombos = OUTCOME_KEYS.length ** legCount
  for (let i = 0; i < totalCombos; i++) {
    let rem = i
    let jointP = 1
    const legGrades: OutcomeKey[] = []
    for (let leg = 0; leg < legCount; leg++) {
      const grade = OUTCOME_KEYS[rem % OUTCOME_KEYS.length]
      rem = Math.floor(rem / OUTCOME_KEYS.length)
      legGrades.push(grade)
      jointP *= legProbs[leg][grade] ?? 0
    }
    if (jointP <= 0) continue

    let fallDeduction = 0
    const legCodes = parts.map((p, leg) => {
      const grade = legGrades[leg]
      if (grade === 'fall') {
        fallDeduction += FALL_DEDUCTION_SP
        // Mirrors the solo-jump fallback: price a fall off whichever degraded grade the
        // catalogue actually has a value for.
        const downVal = elementValueForTables(`${p}<<`, tables)
        return downVal > 0 ? `${p}<<` : `${p}<`
      }
      return `${p}${ROTATION_GRADE_SUFFIX[grade]}`
    })
    const value = elementValueForTables(legCodes.join('+'), tables) - fallDeduction
    ev += jointP * value
  }

  return { ev, confidence: worstConfidence(allConfs) }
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

  if (code.includes('+')) {
    const combo = comboExpectedValue(code, doc, entry, profile)
    if (combo) {
      return {
        ev: Math.round(combo.ev * 10000) / 10000,
        confidence: combo.confidence,
        evTier: 'outcome-distribution',
      }
    }
  } else {
    const dist = entry?.outcomeDistribution
    const resolved = dist ? legOutcomeProbs(dist) : null
    if (resolved) {
      const values = outcomeValues(code, doc)
      const ev = Object.entries(resolved.probs).reduce(
        (sum, [k, p]) => sum + p * (values[k] ?? base),
        0,
      )
      return {
        ev: Math.round(ev * 10000) / 10000,
        confidence: worstConfidence(resolved.confs),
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
