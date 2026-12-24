/**
 * Pure aggregation: parsed scoresheets -> roster updates. No I/O, no store access — the store
 * mutator in `document/domains/athleteStore.ts` is a thin wrapper around this.
 */
import { parseSingleJump } from '../rosterIntel'
import type { AthleteProfile, Estimate, EstimateConfidence, OutcomeDistribution, RosterEntry } from '../types-athlete'
import {
  classifyOutcome,
  scoresheetFingerprint,
  type OutcomeCategory,
  type ParsedElement,
  type ParsedScoresheet,
} from './scoresheetParser'

type RosterCategory = 'jumps' | 'spins' | 'steps'

interface DecomposedObservation {
  category: RosterCategory
  code: string
  goe: number
  outcome: OutcomeCategory
}

const OUTCOME_CATEGORIES: OutcomeCategory[] = ['clean', 'quarter', 'under', 'downgrade', 'fall']

function classifyCategory(code: string): RosterCategory | null {
  if (/^(StSq|ChSq)/.test(code)) return 'steps'
  if (code.includes('Sp')) return 'spins'
  return null
}

/** A code the sheet marked base value 0 with no judge marks is not a real attempt — exclude it. */
function isRealAttempt(el: ParsedElement): boolean {
  return el.baseValue > 0 || el.judgeMarks.some((m) => m != null)
}

function decomposeElement(el: ParsedElement, warnings: string[]): DecomposedObservation[] {
  if (!isRealAttempt(el)) {
    warnings.push(`#${el.index} ${el.code}: zero base value with no judge marks — treated as no attempt, excluded.`)
    return []
  }

  // SEQ, COMBO and REP describe the element; they are not jumps in it.
  const legs = el.code.split('+').filter((p) => !/^(SEQ|COMBO|REP)\*?$/i.test(p))
  const jumpParts = legs.map((p) => parseSingleJump(p))
  if (jumpParts.every((p) => p != null)) {
    return jumpParts.map((p, i) => ({
      category: 'jumps' as const,
      code: `${p!.rotations}${p!.type}`,
      goe: el.goe,
      // Rotation calls sit on their own leg. The Info column is per element: a fall ends the
      // element, so it belongs to the last jump done.
      outcome: classifyOutcome({
        code: legs[i],
        infoFlag: i === legs.length - 1 ? el.infoFlag : undefined,
      }),
    }))
  }

  const category = classifyCategory(el.code)
  if (!category) {
    warnings.push(`#${el.index} ${el.code}: could not classify as jump/spin/step — skipped.`)
    return []
  }
  return [{ category, code: el.code, goe: el.goe, outcome: classifyOutcome(el) }]
}

interface Accumulator {
  n: number
  goeSum: number
  outcomeCounts: Record<OutcomeCategory, number>
}

function newAccumulator(): Accumulator {
  return { n: 0, goeSum: 0, outcomeCounts: { clean: 0, quarter: 0, under: 0, downgrade: 0, fall: 0 } }
}

function estimateValue(e: number | Estimate | undefined): number | undefined {
  if (e == null) return undefined
  return typeof e === 'number' ? e : e.value
}

function estimateN(e: number | Estimate | undefined): number {
  if (e == null) return 0
  return typeof e === 'number' ? 1 : (e.n ?? 1)
}

function confidenceForN(n: number): EstimateConfidence {
  return n <= 1 ? 'single-sample' : 'multi-sample'
}

function combine(existingValue: number | undefined, existingN: number, batchSum: number, batchN: number) {
  const combinedN = existingN + batchN
  const combinedValue = existingN > 0 && existingValue != null
    ? (existingValue * existingN + batchSum) / combinedN
    : batchSum / batchN
  return { value: combinedValue, n: combinedN }
}

export interface RosterMergeResult {
  roster: AthleteProfile['roster']
  warnings: string[]
  updatedCodes: string[]
  skippedManualOverrideCodes: string[]
}

export function mergeScoresheetIntoRoster(
  roster: AthleteProfile['roster'],
  sheets: ParsedScoresheet[],
  asOf: string,
): RosterMergeResult {
  const warnings: string[] = sheets.flatMap((s) => s.warnings)
  const accumulators: Record<RosterCategory, Map<string, Accumulator>> = {
    jumps: new Map(),
    spins: new Map(),
    steps: new Map(),
  }

  const distinct = new Map(sheets.map((s) => [scoresheetFingerprint(s), s]))
  for (const sheet of distinct.values()) {
    for (const el of sheet.elements) {
      for (const obs of decomposeElement(el, warnings)) {
        const map = accumulators[obs.category]
        const acc = map.get(obs.code) ?? newAccumulator()
        acc.n += 1
        acc.goeSum += obs.goe
        acc.outcomeCounts[obs.outcome] += 1
        map.set(obs.code, acc)
      }
    }
  }

  const updatedCodes: string[] = []
  const skippedManualOverrideCodes: string[] = []
  const nextRoster: AthleteProfile['roster'] = {
    jumps: [...roster.jumps],
    spins: [...roster.spins],
    steps: [...roster.steps],
  }

  for (const category of ['jumps', 'spins', 'steps'] as const) {
    const map = accumulators[category]
    if (map.size === 0) continue
    const list = [...nextRoster[category]]

    for (const [code, acc] of map) {
      const existingIndex = list.findIndex((e) => e.code === code)
      const existing = existingIndex >= 0 ? list[existingIndex] : undefined

      if (existing?.manualOverride) {
        skippedManualOverrideCodes.push(code)
        continue
      }

      const cleanCount = acc.outcomeCounts.clean
      // Attempts behind the current rate: counted by earlier imports, or one coach estimate.
      const existingSuccessN =
        existing?.successRate == null ? 0 : estimateN(existing.outcomeDistribution?.clean) || 1
      const { value: successRate } = combine(existing?.successRate, existingSuccessN, cleanCount, acc.n)

      const existingGoe = estimateValue(existing?.expectedGOE)
      const existingGoeN = estimateN(existing?.expectedGOE)
      const goeCombined = combine(existingGoe, existingGoeN, acc.goeSum, acc.n)
      const expectedGOE: Estimate = {
        value: Math.round(goeCombined.value * 1000) / 1000,
        n: goeCombined.n,
        confidence: confidenceForN(goeCombined.n),
        source: 'scoresheet-import',
        asOf,
      }

      const outcomeDistribution: OutcomeDistribution = {}
      for (const cat of OUTCOME_CATEGORIES) {
        const existingCatValue = estimateValue(existing?.outcomeDistribution?.[cat])
        const existingCatN = estimateN(existing?.outcomeDistribution?.[cat])
        const catCombined = combine(existingCatValue, existingCatN, acc.outcomeCounts[cat], acc.n)
        outcomeDistribution[cat] = {
          value: Math.round(catCombined.value * 1000) / 1000,
          n: catCombined.n,
          confidence: confidenceForN(catCombined.n),
          source: 'scoresheet-import',
          asOf,
        }
      }

      const nextEntry: RosterEntry = {
        ...existing,
        code,
        enabled: true,
        successRate: Math.round(successRate * 1000) / 1000,
        expectedGOE,
        outcomeDistribution,
      }

      if (existingIndex >= 0) list[existingIndex] = nextEntry
      else list.push(nextEntry)
      updatedCodes.push(code)
    }

    nextRoster[category] = list
  }

  return { roster: nextRoster, warnings, updatedCodes, skippedManualOverrideCodes }
}
