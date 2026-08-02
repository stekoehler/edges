/** Program score forecast — planned TES (BV + GOE) + PCS → TSS. */

import { plannedPcsTotal, resolveProgramPcsBaseline } from '../studio/pcsDefaults'
import { derivedBaseValue } from '../studio/bvDisplay'
import type { AthleteProfile } from '../types-athlete'
import type { ProgramDocument, ProgramEvent } from '../types'
import { DEFAULT_PLANNED_GOE } from './score'
import {
  varietyBonusPoints,
  varietyProgress,
  type VarietyProgress,
} from './jumpVarietyBonus'
import {
  achievementBonusPoints,
  achievementProgress,
  type AchievementProgress,
} from './jumpAchievementBonus'
import { resolveProfile, type RequirementsProfile } from '../data/registry'

/** ISU GOE scale factor per element family (Comm 2701). */
export const GOE_FACTOR_JUMP = 0.5
export const GOE_FACTOR_SPIN_SEQ = 0.35

export function goeFactorForElementType(elementType?: string): number {
  if (!elementType) return GOE_FACTOR_SPIN_SEQ
  if (elementType.includes('jump')) return GOE_FACTOR_JUMP
  return GOE_FACTOR_SPIN_SEQ
}

export interface ElementScoreLine {
  eventId: string
  code: string
  elementType?: string
  baseValue: number
  plannedGoe: number
  goePoints: number
  total: number
}

export interface ProgramScoreForecast {
  tes: number
  pcs: number
  tss: number
  elements: ElementScoreLine[]
  bonuses: { varietyJump: number; achievement: number }
  varietyProgress: VarietyProgress | null
  achievementProgress: AchievementProgress | null
  pcsComponents: {
    composition: number
    presentation: number
    skatingSkills: number
    segmentFactor: number
  }
  pcsSource: ReturnType<typeof resolveProgramPcsBaseline>['source']
}

export function elementScoreLine(
  event: ProgramEvent,
  doc: ProgramDocument,
): ElementScoreLine | null {
  if (event.kind !== 'element' || !event.element) return null
  const code = event.element.code
  const baseValue = derivedBaseValue(code, doc, event.element.plannedBaseValue) ?? 0
  const plannedGoe = event.element.plannedGOE ?? DEFAULT_PLANNED_GOE
  const factor = goeFactorForElementType(event.element.type)
  const goePoints = Math.round(baseValue * factor * plannedGoe * 100) / 100
  const total = Math.round((baseValue + goePoints) * 100) / 100
  return {
    eventId: event.id,
    code,
    elementType: event.element.type,
    baseValue,
    plannedGoe,
    goePoints,
    total,
  }
}

export function scoreProgram(
  doc: ProgramDocument,
  profile?: AthleteProfile | null,
  requirementsProfile?: RequirementsProfile | null,
): ProgramScoreForecast {
  const elements = doc.events
    .filter((e) => e.kind === 'element' && e.element)
    .sort((a, b) => a.time.startSec - b.time.startSec)
    .map((e) => elementScoreLine(e, doc))
    .filter((line): line is ElementScoreLine => line != null)

  const elementTes = Math.round(elements.reduce((sum, line) => sum + line.total, 0) * 100) / 100
  const reqProfile = requirementsProfile ?? resolveProfile(doc)
  const varietyJump = varietyBonusPoints(doc, reqProfile)
  const achievement = achievementBonusPoints(doc, reqProfile)
  const tes = Math.round((elementTes + varietyJump + achievement) * 100) / 100
  const pcsBaseline = resolveProgramPcsBaseline(doc, profile ?? null)
  const pcs = plannedPcsTotal(pcsBaseline)
  const tss = Math.round((tes + pcs) * 100) / 100

  return {
    tes,
    pcs,
    tss,
    elements,
    bonuses: { varietyJump, achievement },
    varietyProgress: varietyProgress(doc, reqProfile),
    achievementProgress: achievementProgress(doc, reqProfile),
    pcsComponents: {
      composition: pcsBaseline.composition,
      presentation: pcsBaseline.presentation,
      skatingSkills: pcsBaseline.skatingSkills,
      segmentFactor: pcsBaseline.segmentFactor,
    },
    pcsSource: pcsBaseline.source,
  }
}
