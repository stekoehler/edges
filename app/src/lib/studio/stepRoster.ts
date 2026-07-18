/** Step / sequence roster: explicit storage + implied lower sequence levels. */

import type { StepLevel, StepSeqType } from '../elementCode'
import type { RosterEntry } from '../types-athlete'

const SEQ_LEVEL_RANK: Record<StepLevel, number> = { '1': 1, '2': 2, '3': 3, '4': 4 }

const SEQ_PATTERN = /^(StSq|ChSq|Cho)([1-4])$/

function activeStepCodes(entries: RosterEntry[]): string[] {
  return entries.filter((e) => e.enabled !== false).map((e) => e.code)
}

function parseSeq(code: string): { type: StepSeqType; level: StepLevel } | null {
  const m = code.match(SEQ_PATTERN)
  if (!m) return null
  return { type: m[1] as StepSeqType, level: m[2] as StepLevel }
}

/** Sequence at level N implies same sequence at levels 1..N; turns are exact-match only. */
export function isStepCodeKnown(code: string, entries: RosterEntry[]): boolean {
  const known = activeStepCodes(entries)
  if (!known.length) return true
  if (known.includes(code)) return true

  const want = parseSeq(code)
  if (!want) return known.includes(code)

  return known.some((k) => {
    const have = parseSeq(k)
    if (!have || have.type !== want.type) return false
    return SEQ_LEVEL_RANK[have.level] >= SEQ_LEVEL_RANK[want.level]
  })
}

export function impliedStepCodes(entries: RosterEntry[]): Set<string> {
  const codes = new Set<string>()
  for (const code of activeStepCodes(entries)) {
    const seq = parseSeq(code)
    if (!seq) {
      codes.add(code)
      continue
    }
    for (const level of Object.keys(SEQ_LEVEL_RANK) as StepLevel[]) {
      if (SEQ_LEVEL_RANK[level] <= SEQ_LEVEL_RANK[seq.level]) {
        codes.add(`${seq.type}${level}`)
      }
    }
  }
  return codes
}

export function stepSeqTypeKnown(seqType: StepSeqType, entries: RosterEntry[]): boolean {
  return activeStepCodes(entries).some((c) => parseSeq(c)?.type === seqType)
}
