/** Which jump elements count more (second half) or less (repeated solo) than their table value. */

import type { RequirementsProfile } from '../data/registry'
import type { ProgramDocument } from '../types'
import { jumpPassElements } from './complianceHelpers'
import { listedLegs } from './jumpLegs'
import { roundPoints } from './roundPoints'

export interface JumpCredit {
  /** Share of base value for the second solo execution of the same jump; 1 = full. */
  repeatFactor: number
  /** Second-half factor; 1 = none. */
  halfFactor: number
}

export function jumpCredits(
  doc: ProgramDocument,
  profile: RequirementsProfile | null | undefined,
): Map<string, JumpCredit> {
  const credits = new Map<string, JumpCredit>()
  const { secondHalfBonus, repeatedSolo } = profile?.jumps ?? {}
  if (!profile || (!secondHalfBonus && !repeatedSolo)) return credits

  const jumps = jumpPassElements(doc)
    .slice()
    .sort((a, b) => a.time.startSec - b.time.startSec)
    .map((e) => ({
      id: e.id,
      startSec: e.time.startSec,
      keys: listedLegs(e.element!.code)
        .filter((leg) => leg.rotations >= (repeatedSolo?.minRotations ?? 0))
        .map((leg) => `${leg.rotations}${leg.type}`),
      solo: e.element!.type === 'jump',
    }))

  // Rule 353: the half is measured on the required time, not on the length of the music.
  const half = profile.durationSec.target / 2
  const late = secondHalfBonus
    ? jumps.filter((j) => j.startSec >= half).slice(-secondHalfBonus.lastElements)
    : []
  const inMulti = new Set(jumps.filter((j) => !j.solo).flatMap((j) => j.keys))
  const doneSolo = new Set<string>()

  for (const j of jumps) {
    const key = j.solo ? j.keys[0] : undefined
    const repeated = key != null && doneSolo.has(key) && !inMulti.has(key)
    if (key) doneSolo.add(key)
    credits.set(j.id, {
      repeatFactor: repeated ? (repeatedSolo?.factor ?? 1) : 1,
      halfFactor: late.includes(j) ? secondHalfBonus!.factor : 1,
    })
  }
  return credits
}

/** Each factor is applied and rounded on its own, as the protocol does. */
export function creditedBaseValue(baseValue: number, credit: JumpCredit | undefined): number {
  if (!credit) return baseValue
  let value = baseValue
  if (credit.repeatFactor !== 1) value = roundPoints(value * credit.repeatFactor)
  if (credit.halfFactor !== 1) value = roundPoints(value * credit.halfFactor)
  return value
}
