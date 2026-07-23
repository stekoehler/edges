/** Roster-legal candidate codes per program slot (incl. derived combos). */

import { comboInternalLegsValid } from './placementPhysics'
import { explicitSingleJumps, isComboJumpCode, resolveJumpCell } from './jumpRoster'
import { impliedSpinCodes } from './spinRoster'
import { turnCodesFromCatalogue } from './turnCandidates'
import { isCompileableTurnEvent } from '../engine/stepSequence'
import type { AthleteProfile, RosterEntry } from '../types-athlete'
import type { ProgramEvent } from '../types'

function enabledCodes(entries: RosterEntry[]): string[] {
  return entries.filter((e) => e.enabled !== false).map((e) => e.code)
}

function combosFromSingles(singles: string[]): string[] {
  const out = new Set<string>()
  for (const a of singles) {
    for (const b of singles) {
      const combo = `${a}+${b}`
      if (comboInternalLegsValid(combo)) out.add(combo)
    }
  }
  return [...out]
}

/** Whether a code is in the athlete roster (explicit or implied easier), for optimizer gating. */
export function isKnownRosterCode(
  profile: AthleteProfile,
  code: string,
  elementType: string,
): boolean {
  if (isComboJumpCode(code)) {
    return code.split('+').every((part) => {
      const leg = part.trim()
      return resolveJumpCell(profile.roster.jumps, leg).state !== 'absent'
    })
  }
  if (elementType.includes('jump')) {
    return resolveJumpCell(profile.roster.jumps, code).state !== 'absent'
  }
  if (elementType === 'spin' || elementType.includes('spin')) {
    return impliedSpinCodes(profile.roster.spins).has(code)
  }
  if (elementType === 'step_sequence' || elementType.includes('step')) {
    return profile.roster.steps.some((e) => e.enabled !== false && e.code === code)
  }
  return (
    profile.roster.jumps.some((e) => e.enabled !== false && e.code === code) ||
    profile.roster.spins.some((e) => e.enabled !== false && e.code === code) ||
    profile.roster.steps.some((e) => e.enabled !== false && e.code === code)
  )
}

function uniqueOrdered(codes: string[], currentCode?: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  if (currentCode && !seen.has(currentCode)) {
    seen.add(currentCode)
    out.push(currentCode)
  }
  for (const code of codes) {
    if (seen.has(code)) continue
    seen.add(code)
    out.push(code)
  }
  return out
}

export type RosterFilterKind = 'jump' | 'spin' | 'step'

/** Browse roster by element family (jumps incl. derived combos). */
export function rosterCodesForFilter(profile: AthleteProfile, kind: RosterFilterKind): string[] {
  const singles = enabledCodes(explicitSingleJumps(profile.roster.jumps))
  if (kind === 'jump') {
    return uniqueOrdered([...combosFromSingles(singles), ...singles])
  }
  if (kind === 'spin') return uniqueOrdered(enabledCodes(profile.roster.spins))
  return uniqueOrdered(enabledCodes(profile.roster.steps))
}

/** Default roster filter tab from the selected program event. */
export function rosterFilterForEvent(event: ProgramEvent | null): RosterFilterKind {
  if (!event) return 'jump'
  if (isCompileableTurnEvent(event)) return 'step'
  const t = event.element?.type ?? ''
  if (t === 'jump_combo' || t === 'jump_sequence' || t.includes('jump')) return 'jump'
  if (t.includes('spin')) return 'spin'
  if (t === 'step_sequence' || t.includes('step')) return 'step'
  return 'jump'
}

/** Candidate element codes for optimizer / slot advisor. */
export function candidatesForSlot(profile: AthleteProfile, event: ProgramEvent): string[] {
  const t = event.element?.type ?? ''
  const current = event.element?.code
  const singles = enabledCodes(explicitSingleJumps(profile.roster.jumps))

  if (t === 'jump_combo' || t === 'jump_sequence') {
    return uniqueOrdered([...combosFromSingles(singles), ...singles], current)
  }
  if (t.includes('jump')) {
    return uniqueOrdered(singles, current)
  }
  if (t === 'spin') {
    return uniqueOrdered([...impliedSpinCodes(profile.roster.spins)], current)
  }
  if (t === 'step_sequence') {
    return uniqueOrdered(enabledCodes(profile.roster.steps), current)
  }
  if (isCompileableTurnEvent(event)) {
    return uniqueOrdered(turnCodesFromCatalogue(), current)
  }
  if (t.includes('step')) {
    return uniqueOrdered(enabledCodes(profile.roster.steps), current)
  }

  return uniqueOrdered(
    [
      ...singles,
      ...enabledCodes(profile.roster.spins),
      ...enabledCodes(profile.roster.steps),
    ],
    current,
  )
}

export function isComboCode(code: string): boolean {
  return isComboJumpCode(code)
}
