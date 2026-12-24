/** Program score forecast — planned TES (BV + GOE) + PCS → TSS. */

import { plannedPcsTotal, resolveProgramPcsBaseline } from '../studio/pcsDefaults'
import { derivedBaseValue } from '../studio/bvDisplay'
import type { AthleteProfile } from '../types-athlete'
import type { ProgramDocument, ProgramEvent } from '../types'
import { creditedBaseValue, jumpCredits, type JumpCredit } from './jumpCredits'
import { DEFAULT_PLANNED_GOE, goePoints as goePointsFor } from './score'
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

export interface ElementScoreLine {
  eventId: string
  code: string
  elementType?: string
  /** As credited: includes the second-half factor and the repeated-jump reduction. */
  baseValue: number
  secondHalf: boolean
  repeated: boolean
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
  credit?: JumpCredit,
): ElementScoreLine | null {
  if (event.kind !== 'element' || !event.element) return null
  const code = event.element.code
  const tableValue = derivedBaseValue(code, doc, event.element.plannedBaseValue) ?? 0
  const baseValue = creditedBaseValue(tableValue, credit)
  const plannedGoe = event.element.plannedGOE ?? DEFAULT_PLANNED_GOE
  // Neither factor touches GOE (Rule 353 1.h)iii; Comm 2786 remark 5).
  const goePoints = goePointsFor(code, plannedGoe, tableValue, doc)
  const total = Math.round((baseValue + goePoints) * 100) / 100
  return {
    eventId: event.id,
    code,
    elementType: event.element.type,
    baseValue,
    secondHalf: (credit?.halfFactor ?? 1) !== 1,
    repeated: (credit?.repeatFactor ?? 1) !== 1,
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
  const reqProfile = requirementsProfile ?? resolveProfile(doc)
  const credits = jumpCredits(doc, reqProfile)
  const elements = doc.events
    .filter((e) => e.kind === 'element' && e.element)
    .sort((a, b) => a.time.startSec - b.time.startSec)
    .map((e) => elementScoreLine(e, doc, credits.get(e.id)))
    .filter((line): line is ElementScoreLine => line != null)

  const elementTes = Math.round(elements.reduce((sum, line) => sum + line.total, 0) * 100) / 100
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
