/** Advanced Novice achievement bonus — scoring/optimizer only. */

import type { RequirementsProfile } from '../data/registry'
import { jumpPassElements } from './complianceHelpers'
import { listedLegs, parseComboLegs } from './jumpLegs'
import type { ProgramDocument } from '../types'

export interface AchievementSlotAward {
  slotId: string
  leg: string
  points: number
}

export interface AchievementProgress {
  maxTotal: number
  earned: number
  awards: AchievementSlotAward[]
  pending: string[]
}

function legsInExecutionOrder(doc: ProgramDocument): { raw: string; type: string; rotations: number }[] {
  const legs: { raw: string; type: string; rotations: number }[] = []
  for (const e of jumpPassElements(doc)) {
    const code = e.element?.code ?? ''
    const type = e.element?.type
    if (type === 'jump') {
      const parsed = parseComboLegs(code).filter((l) => l.type && l.type !== 'Eu')
      for (const leg of parsed) {
        legs.push({ raw: leg.raw, type: leg.type, rotations: leg.rotations })
      }
    } else if (code.includes('+')) {
      for (const leg of listedLegs(code)) {
        legs.push({ raw: leg.raw, type: leg.type, rotations: leg.rotations })
      }
    }
  }
  return legs
}

function legMatchesSlot(
  leg: { type: string; rotations: number },
  match?: { type?: string; rotations?: number; minRotations?: number },
): boolean {
  if (!match) return false
  if (match.type && leg.type !== match.type) return false
  if (match.rotations != null && leg.rotations !== match.rotations) return false
  if (match.minRotations != null && leg.rotations < match.minRotations) return false
  return true
}

export function achievementBonusConfig(profile: RequirementsProfile | null | undefined) {
  return profile?.jumps?.achievementBonus ?? null
}

export function achievementProgress(
  doc: ProgramDocument,
  profile: RequirementsProfile | null | undefined,
): AchievementProgress | null {
  const config = achievementBonusConfig(profile)
  if (!config?.slots?.length) return null

  const legs = legsInExecutionOrder(doc)
  const awards: AchievementSlotAward[] = []
  const usedTripleTypes = new Set<string>()
  const usedLegIndices = new Set<number>()
  let earned = 0
  const maxTotal =
    config.maxTotal ??
    config.slots.reduce((s: number, sl) => s + (sl.points ?? 1), 0)

  for (const slot of config.slots) {
    if (earned >= maxTotal) break
    const maxAwards = slot.maxAwards ?? 1
    let slotAwards = 0
    for (let i = 0; i < legs.length; i++) {
      if (earned >= maxTotal || slotAwards >= maxAwards) break
      if (usedLegIndices.has(i)) continue
      const leg = legs[i]
      if (!legMatchesSlot(leg, slot.match)) continue
      if (slot.match?.minRotations != null && leg.rotations >= 3) {
        if (slot.distinctBy === 'type' && usedTripleTypes.has(leg.type)) continue
      }
      awards.push({ slotId: slot.id, leg: leg.raw, points: slot.points ?? 1 })
      usedLegIndices.add(i)
      earned += slot.points ?? 1
      slotAwards++
      if (leg.rotations >= 3) usedTripleTypes.add(leg.type)
    }
  }

  const pending: string[] = []
  if (earned < maxTotal) {
    for (const slot of config.slots) {
      const have = awards.filter((a) => a.slotId === slot.id).length
      const need = slot.maxAwards ?? 1
      if (have < need) pending.push(slot.id)
    }
  }

  return { maxTotal, earned, awards, pending }
}

export function achievementBonusPoints(
  doc: ProgramDocument,
  profile: RequirementsProfile | null | undefined,
): number {
  return achievementProgress(doc, profile)?.earned ?? 0
}

export function achievementBonusNote(
  before: AchievementProgress | null,
  after: AchievementProgress | null,
): string | undefined {
  if (!before || !after) return undefined
  const gained = after.earned - before.earned
  if (gained <= 0) return undefined
  if (after.earned >= after.maxTotal) {
    return `Completes achievement bonus (+${after.maxTotal})`
  }
  return `Adds +${gained} toward achievement bonus (max +${after.maxTotal})`
}
