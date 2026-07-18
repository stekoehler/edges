/**
 * Program competition context → requirements profile resolution.
 * Profiles are data-defined (data/profiles/*.json + manifest); this module derives ids.
 */

import {
  listRequirementsProfileIds,
  loadRequirementsProfile,
  type RequirementsProfile,
} from '../data/registry'
import type { ProgramCompetition, ProgramDocument, ProgramSegment, RulesetMode } from '../types'
import type { AgeGroup } from '../types-athlete'

export const DEFAULT_COMPETITION_SEASON = '2025-26'
export const DEFAULT_SOV_TABLE_ID = 'isu.comm2701.sov.2025-26'

export const PROGRAM_SEGMENT_OPTIONS = ['short', 'free', 'show'] as const
export const PROGRAM_CATEGORY_OPTIONS = [
  'grassroots',
  'juvenile',
  'pre-novice',
  'novice',
  'intermediate',
  'junior',
  'senior',
] as const
export const PROGRAM_GENDER_OPTIONS = ['ladies', 'men', 'pairs', 'ice_dance'] as const

export type CompetitionGender = (typeof PROGRAM_GENDER_OPTIONS)[number]

export interface ProgramContextAxes {
  discipline: string
  segment: ProgramSegment
  category: string
  gender: CompetitionGender
  season: string
}

export interface DerivedRuleset {
  id: string
  sovTableId: string
  profile: RequirementsProfile
  matchScore: number
}

export interface ProgramContextPatch {
  segment?: ProgramSegment
  discipline?: string
  category?: string
  gender?: CompetitionGender
  season?: string
  rulesetMode?: RulesetMode
  rulesetId?: string
  /** When true (default), set music.durationSec from matched profile target. */
  syncDuration?: boolean
}

export function normalizeProgramSegment(raw?: string | null): ProgramSegment {
  if (raw === 'free' || raw === 'show' || raw === 'short') return raw
  return 'short'
}

export function segmentLabel(segment: ProgramSegment): string {
  if (segment === 'free') return 'Free'
  if (segment === 'show') return 'Show'
  return 'Short'
}

export function rulesetModeForDocument(doc: ProgramDocument): RulesetMode {
  return doc.ruleset?.mode === 'manual' ? 'manual' : 'auto'
}

export function readProgramContext(doc: ProgramDocument): ProgramContextAxes {
  const discipline = doc.discipline ?? 'singles'
  const genderDefault: CompetitionGender =
    discipline === 'pairs' ? 'pairs' : discipline === 'ice_dance' ? 'ice_dance' : 'ladies'
  return {
    discipline,
    segment: normalizeProgramSegment(doc.segment),
    category: doc.competition?.category ?? 'junior',
    gender: (doc.competition?.gender as CompetitionGender | undefined) ?? genderDefault,
    season: doc.competition?.season ?? DEFAULT_COMPETITION_SEASON,
  }
}

/** Suggest ISU-ish category from athlete age group — coach confirms in Program settings. */
export function suggestCategoryFromAgeGroup(ageGroup?: string | null): string {
  if (!ageGroup) return 'junior'
  const map: Partial<Record<AgeGroup, string>> = {
    grassroots: 'grassroots',
    juvenile: 'juvenile',
    'pre-novice': 'pre-novice',
    novice: 'novice',
    intermediate: 'intermediate',
    junior: 'junior',
    senior: 'senior',
  }
  return map[ageGroup as AgeGroup] ?? 'junior'
}

export function suggestGenderFromDiscipline(discipline?: string | null): CompetitionGender {
  if (discipline === 'pairs') return 'pairs'
  if (discipline === 'ice_dance') return 'ice_dance'
  return 'ladies'
}

function profileMatchesAxes(profile: RequirementsProfile, axes: ProgramContextAxes): boolean {
  if (profile.discipline && profile.discipline !== axes.discipline) return false
  if (profile.segment && profile.segment !== axes.segment) return false
  if (profile.category && profile.category !== axes.category) return false
  if (profile.gender && profile.gender !== axes.gender) return false
  if (profile.season && profile.season !== axes.season) return false
  return true
}

function profileMatchScore(profile: RequirementsProfile, axes: ProgramContextAxes): number {
  let score = 0
  if (profile.discipline === axes.discipline) score += 8
  if (profile.segment === axes.segment) score += 8
  if (profile.category === axes.category) score += 4
  if (profile.gender === axes.gender) score += 4
  if (profile.season === axes.season) score += 2
  else if (!profile.season) score += 1
  return score
}

/** Rank registered profiles that match the program axes (best first). */
export function rankMatchingProfiles(axes: ProgramContextAxes): DerivedRuleset[] {
  const ranked: DerivedRuleset[] = []
  for (const id of listRequirementsProfileIds()) {
    const profile = loadRequirementsProfile(id)
    if (!profile || profile.profileId !== id) continue
    if (!profileMatchesAxes(profile, axes)) continue
    ranked.push({
      id,
      sovTableId: profile.sovTableId ?? DEFAULT_SOV_TABLE_ID,
      profile,
      matchScore: profileMatchScore(profile, axes),
    })
  }
  ranked.sort((a, b) => b.matchScore - a.matchScore || a.id.localeCompare(b.id))
  return ranked
}

export function deriveRulesetProfile(axes: ProgramContextAxes): DerivedRuleset | null {
  return rankMatchingProfiles(axes)[0] ?? null
}

export function applyProgramContextPatch(
  doc: ProgramDocument,
  patch: ProgramContextPatch,
): ProgramDocument {
  const competition: ProgramCompetition = { ...doc.competition }
  if (patch.category !== undefined) competition.category = patch.category
  if (patch.gender !== undefined) competition.gender = patch.gender
  if (patch.season !== undefined) competition.season = patch.season

  const discipline = patch.discipline ?? doc.discipline
  if (patch.discipline !== undefined && patch.gender === undefined) {
    competition.gender = suggestGenderFromDiscipline(discipline)
  }

  const ruleset = { ...doc.ruleset }
  if (patch.rulesetMode !== undefined) ruleset.mode = patch.rulesetMode
  if (patch.rulesetId !== undefined) ruleset.id = patch.rulesetId

  let next: ProgramDocument = {
    ...doc,
    discipline,
    segment: patch.segment ?? doc.segment,
    competition,
    ruleset,
  }

  next = syncDocumentRuleset(next)

  const syncDuration = patch.syncDuration !== false
  if (syncDuration) {
    const profile = loadRequirementsProfile(next.ruleset?.id ?? '')
    if (profile?.durationSec?.target != null) {
      next = {
        ...next,
        music: { ...next.music, durationSec: profile.durationSec.target },
      }
    }
  }

  return next
}

/** Apply auto derivation or preserve manual ruleset id. */
export function syncDocumentRuleset(doc: ProgramDocument): ProgramDocument {
  const mode = rulesetModeForDocument(doc)
  if (mode === 'manual') {
    const id = doc.ruleset?.id
    if (!id) return doc
    const profile = loadRequirementsProfile(id)
    return {
      ...doc,
      ruleset: {
        mode: 'manual',
        id,
        sovTableId: doc.ruleset?.sovTableId ?? profile?.sovTableId ?? DEFAULT_SOV_TABLE_ID,
      },
    }
  }

  const axes = readProgramContext(doc)
  const derived = deriveRulesetProfile(axes)
  if (!derived) {
    return {
      ...doc,
      ruleset: {
        mode: 'auto',
        sovTableId: doc.ruleset?.sovTableId ?? DEFAULT_SOV_TABLE_ID,
      },
    }
  }

  return {
    ...doc,
    ruleset: {
      mode: 'auto',
      id: derived.id,
      sovTableId: derived.sovTableId,
    },
  }
}

export function programContextStatus(doc: ProgramDocument): {
  axes: ProgramContextAxes
  mode: RulesetMode
  resolvedId: string | undefined
  matchCount: number
  profileFound: boolean
} {
  const axes = readProgramContext(doc)
  const mode = rulesetModeForDocument(doc)
  const matches = rankMatchingProfiles(axes)
  const resolvedId = doc.ruleset?.id
  const profileFound = resolvedId ? loadRequirementsProfile(resolvedId) != null : false
  return {
    axes,
    mode,
    resolvedId,
    matchCount: matches.length,
    profileFound,
  }
}
