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

export const DEFAULT_COMPETITION_SEASON = '2026-27'
export const DEFAULT_SOV_TABLE_ID = 'isu.comm2786.sov.2026-27'

/** Coach-facing season picker — stored value stays `YYYY-YY` for profile matching. */
export const COMPETITION_SEASON_OPTIONS = [
  { value: '2026-27', label: '26/27' },
  { value: '2025-26', label: '25/26' },
] as const

export function formatSeasonShort(season: string): string {
  const m = season.match(/^(\d{4})-(\d{2})$/)
  if (m) return `${m[1].slice(-2)}/${m[2]}`
  return season
}

/** Parse `YYYY-YY` from a profile id or SOV table id (e.g. `isu.singles.2025-26.junior.ladies.sp`). */
export function inferSeasonFromProfileRef(ref: string): string | null {
  const m = ref.match(/\.(\d{4}-\d{2})(?:\.|$)/)
  return m?.[1] ?? null
}

export function programGenderFromProfileGender(
  profileGender: string,
  discipline: string,
): ProgramGender {
  if (discipline === 'pairs' || discipline === 'ice_dance') return 'mixed'
  if (profileGender === 'men' || profileGender === 'male') return 'male'
  return 'female'
}

/**
 * Fill missing competition axes from a legacy pinned `ruleset.id` (format 0.2 → 0.3).
 * Avoids stamping the current default season and auto-replacing the pinned profile.
 */
export function legacyCompetitionDefaultsPatch(doc: ProgramDocument): ProgramContextPatch {
  const pinnedId = doc.ruleset?.id?.trim()
  const pinnedProfile = pinnedId ? loadRequirementsProfile(pinnedId) : null
  const ctx = readProgramContext(doc)

  const patch: ProgramContextPatch = {
    discipline: ctx.discipline,
    segment: ctx.segment,
    syncDuration: false,
  }

  if (!doc.competition?.season) {
    patch.season =
      pinnedProfile?.season ??
      (pinnedId ? inferSeasonFromProfileRef(pinnedId) : undefined) ??
      (doc.ruleset?.sovTableId ? inferSeasonFromProfileRef(doc.ruleset.sovTableId) : undefined) ??
      ctx.season
  }

  if (!doc.competition?.category) {
    patch.category = pinnedProfile?.category ?? ctx.category
  }

  if (!doc.competition?.gender) {
    patch.gender = pinnedProfile?.gender
      ? programGenderFromProfileGender(pinnedProfile.gender, ctx.discipline)
      : suggestProgramGender(ctx.discipline)
  }

  if (pinnedId && doc.ruleset?.mode !== 'auto' && doc.ruleset?.mode !== 'manual') {
    patch.rulesetMode = 'manual'
  }

  return patch
}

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

/** Stored on program.competition.gender — coach-facing picker values. */
export const PROGRAM_GENDER_OPTIONS = ['female', 'male', 'mixed'] as const
export type ProgramGender = (typeof PROGRAM_GENDER_OPTIONS)[number]

/** Profile axis for requirements matching (data/profiles/*.json). */
export type ProfileGender = 'ladies' | 'men' | 'pairs' | 'ice_dance'

/** @deprecated Use ProgramGender (stored) or ProfileGender (profile axis). */
export type CompetitionGender = ProfileGender

export interface ProgramContextAxes {
  discipline: string
  segment: ProgramSegment
  category: string
  /** Profile-matching gender axis (ladies/men/pairs/ice_dance). */
  gender: ProfileGender
  season: string
}

export interface ProgramContextPatch {
  segment?: ProgramSegment
  discipline?: string
  category?: string
  /** Coach-facing gender (female/male/mixed). */
  gender?: ProgramGender
  season?: string
  rulesetMode?: RulesetMode
  rulesetId?: string
  /**
   * When true (default), set music.durationSec from the matched profile's target — but only
   * before real audio is attached (`doc.music.audioRef` unset). Once a coach has attached music,
   * durationSec is decoded from that file (see attachMusic.ts) and is authoritative; a category/
   * segment/discipline change must never silently resize it, even when this flag is left at its
   * default. Program length mismatches surface as a compliance finding instead (checkCompliance
   * in engine/compliance.ts already compares music.durationSec against the profile's target).
   */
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

/** ISU novice sub-categories that only skate Free (no Short Program). */
export const FS_ONLY_COMPLIANCE_CATEGORIES = new Set([
  'basic-novice',
  'intermediate-novice',
])

export function shortProgramInScope(category?: string | null): boolean {
  if (!category) return true
  return !FS_ONLY_COMPLIANCE_CATEGORIES.has(category)
}

/** Segment required for compliance profile matching (basic/intermediate novice → FS only). */
export function suggestedSegmentForCategory(
  category: string,
  current: ProgramSegment = 'short',
): ProgramSegment {
  if (FS_ONLY_COMPLIANCE_CATEGORIES.has(category)) return 'free'
  return current
}

export function rulesetModeForDocument(doc: ProgramDocument): RulesetMode {
  return doc.ruleset?.mode === 'manual' ? 'manual' : 'auto'
}

export function programGenderOptions(discipline?: string | null): ProgramGender[] {
  if (discipline === 'pairs' || discipline === 'ice_dance') return ['mixed']
  return ['female', 'male']
}

export function suggestProgramGender(discipline?: string | null): ProgramGender {
  if (discipline === 'pairs' || discipline === 'ice_dance') return 'mixed'
  return 'female'
}

/** Normalize stored competition.gender (incl. legacy ladies/men/pairs). */
export function readStoredProgramGender(
  discipline: string,
  raw?: string | null,
): ProgramGender {
  if (discipline === 'pairs' || discipline === 'ice_dance') return 'mixed'
  if (raw === 'male' || raw === 'men') return 'male'
  if (raw === 'female' || raw === 'ladies') return 'female'
  if (raw === 'mixed') return 'female'
  return suggestProgramGender(discipline)
}

export function profileGenderFromProgram(
  discipline: string,
  gender: ProgramGender,
): ProfileGender {
  if (discipline === 'pairs') return 'pairs'
  if (discipline === 'ice_dance') return 'ice_dance'
  return gender === 'male' ? 'men' : 'ladies'
}

/** @deprecated Use suggestProgramGender */
export function suggestGenderFromDiscipline(discipline?: string | null): ProfileGender {
  return profileGenderFromProgram(discipline ?? 'singles', suggestProgramGender(discipline))
}

export function readProgramContext(doc: ProgramDocument): ProgramContextAxes {
  const discipline = doc.discipline ?? 'singles'
  const programGender = readStoredProgramGender(discipline, doc.competition?.gender)
  return {
    discipline,
    segment: normalizeProgramSegment(doc.segment),
    category: doc.competition?.category ?? 'junior',
    gender: profileGenderFromProgram(discipline, programGender),
    season: doc.competition?.season ?? DEFAULT_COMPETITION_SEASON,
  }
}

export function listProfileIdsForDiscipline(discipline: string): string[] {
  return listRequirementsProfileIds().filter((id) => {
    const profile = loadRequirementsProfile(id)
    if (!profile) return false
    return (profile.discipline ?? 'singles') === discipline
  })
}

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

export interface DerivedRuleset {
  id: string
  sovTableId: string
  profile: RequirementsProfile
  matchScore: number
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
  if (patch.season !== undefined) competition.season = patch.season
  const discipline = patch.discipline ?? doc.discipline
  if (patch.discipline !== undefined && patch.gender === undefined) {
    competition.gender = suggestProgramGender(discipline)
  } else if (patch.gender !== undefined) {
    competition.gender = patch.gender
  }

  const ruleset = { ...doc.ruleset }
  if (patch.rulesetMode !== undefined) ruleset.mode = patch.rulesetMode
  if (patch.rulesetId !== undefined) ruleset.id = patch.rulesetId
  if (patch.discipline !== undefined && ruleset.id) {
    const pinned = loadRequirementsProfile(ruleset.id)
    if (pinned?.discipline && pinned.discipline !== discipline) {
      ruleset.id = undefined
    }
  }

  let next: ProgramDocument = {
    ...doc,
    discipline,
    segment:
      patch.segment ??
      (patch.category !== undefined
        ? suggestedSegmentForCategory(
            patch.category,
            normalizeProgramSegment(doc.segment),
          )
        : doc.segment),
    competition,
    ruleset,
  }

  next = syncDocumentRuleset(next)

  // Once real audio is attached, its decoded length is ground truth — never overwrite it from a
  // context change, regardless of what the caller passes. A coach who fixes a mis-set category
  // after building a program on real music must not have that music silently "resized" out from
  // under their placed elements.
  const hasAttachedMusic = Boolean(doc.music.audioRef)
  const syncDuration = patch.syncDuration !== false && !hasAttachedMusic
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
  const overlay = doc.ruleset?.overlay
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
        ...(overlay ? { overlay } : {}),
      },
    }
  }

  const axes = readProgramContext(doc)
  const segment = suggestedSegmentForCategory(axes.category, axes.segment)
  let docForResolve = doc
  if (segment !== axes.segment) {
    docForResolve = { ...doc, segment }
  }
  const resolveAxes = readProgramContext(docForResolve)
  const derived = deriveRulesetProfile(resolveAxes)
  if (!derived) {
    return {
      ...docForResolve,
      ruleset: {
        mode: 'auto',
        sovTableId: doc.ruleset?.sovTableId ?? DEFAULT_SOV_TABLE_ID,
        ...(overlay ? { overlay } : {}),
      },
    }
  }

  return {
    ...docForResolve,
    ruleset: {
      mode: 'auto',
      id: derived.id,
      sovTableId: derived.sovTableId,
      ...(overlay ? { overlay } : {}),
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
