/** Roster-legal candidate codes per program slot (incl. derived combos). */

import { comboInternalLegsValid } from './placementPhysics'
import { explicitSingleJumps, isComboJumpCode } from './jumpRoster'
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
    return uniqueOrdered(enabledCodes(profile.roster.spins), current)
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
