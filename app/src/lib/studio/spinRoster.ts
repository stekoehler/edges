/** Spin roster: explicit storage + implied easier levels (same type / features). */

import { parseSpinCode, type ParsedSpin } from '../rosterIntel'
import type { SpinBuild, SpinLevel, SpinType } from '../elementCode'
import type { RosterEntry } from '../types-athlete'

const LEVEL_RANK: Record<SpinLevel, number> = {
  '0': 0,
  B: 1,
  '1': 2,
  '2': 3,
  '3': 4,
  '4': 5,
}

function activeSpins(entries: RosterEntry[]): ParsedSpin[] {
  return entries
    .filter((e) => e.enabled !== false)
    .map((e) => parseSpinCode(e.code))
    .filter((s): s is ParsedSpin => s != null)
}

function featuresMatch(roster: ParsedSpin, partial: SpinBuild): boolean {
  if (partial.flyIn === true && !roster.flyIn) return false
  if (partial.changeFoot === true && !roster.changeFoot) return false
  return true
}

function typeMatches(roster: ParsedSpin, partial: SpinBuild): boolean {
  return !partial.type || partial.type === roster.type
}

/** Harder stored spin implies same-type easier levels (and fewer required modifiers). */
export function hasSpinCapability(entries: RosterEntry[], partial: SpinBuild): boolean {
  const spins = activeSpins(entries)
  if (!spins.length) return true
  if (!partial.type && partial.level == null && partial.flyIn == null && partial.changeFoot == null) {
    return true
  }

  for (const s of spins) {
    if (!typeMatches(s, partial)) continue
    if (!featuresMatch(s, partial)) continue
    if (partial.level == null) return true
    if (LEVEL_RANK[partial.level] <= LEVEL_RANK[s.level]) return true
  }
  return false
}

export function impliedSpinCodes(entries: RosterEntry[]): Set<string> {
  const codes = new Set<string>()
  for (const s of activeSpins(entries)) {
    // Mirror hasSpinCapability's "fewer required modifiers" rule — a stored FCSSp4 implies
    // plain SSp/FSSp/CSSp too, not only the exact FCSSp prefix it was stored under.
    const flyInOptions = s.flyIn ? [false, true] : [false]
    const changeFootOptions = s.changeFoot ? [false, true] : [false]
    for (const flyIn of flyInOptions) {
      for (const changeFoot of changeFootOptions) {
        const prefix = `${flyIn ? 'F' : ''}${changeFoot ? 'C' : ''}`
        for (const level of Object.keys(LEVEL_RANK) as SpinLevel[]) {
          if (LEVEL_RANK[level] <= LEVEL_RANK[s.level]) {
            codes.add(`${prefix}${s.type}${level}`)
          }
        }
      }
    }
  }
  return codes
}

export function spinTypeKnown(type: SpinType, entries: RosterEntry[]): boolean {
  return hasSpinCapability(entries, { type })
}

export function spinLevelKnown(type: SpinType, level: SpinLevel, entries: RosterEntry[], partial?: Pick<SpinBuild, 'flyIn' | 'changeFoot'>): boolean {
  return hasSpinCapability(entries, { type, level, ...partial })
}
