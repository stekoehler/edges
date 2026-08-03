import type { ProgramDocument, RulesetMode } from '../types'
import type { AthleteProfile } from '../types-athlete'
import { CURRENT_PROGRAM_FORMAT_VERSION } from './formatVersion'
import { normalizeLoadedProgram } from './normalizeProgram'
import { resolveComplianceCategory } from '../studio/ageGroupResolver'
import {
  DEFAULT_COMPETITION_SEASON,
  DEFAULT_SOV_TABLE_ID,
  applyProgramContextPatch,
  suggestCategoryFromAgeGroup,
  suggestProgramGender,
  syncDocumentRuleset,
  type ProgramContextPatch,
} from '../studio/rulesetResolver'

export interface BlankProgramOptions {
  title?: string
  durationSec?: number
  discipline?: ProgramDocument['discipline']
  segment?: ProgramDocument['segment']
  category?: string
  gender?: string
  season?: string
  rulesetMode?: RulesetMode
  rulesetId?: string
  sovTableId?: string
  /** When false, keep durationSec from options instead of profile target. */
  syncDuration?: boolean
  /** Links the new program to a specific athlete (see blankProgramOptionsFromAthlete) — a
   *  program's athlete is fixed at creation, not picked up from whichever profile happens to
   *  be active in a later session. */
  athleteId?: string
}

/** Blank program document with Olympic rink center origin and empty events. */
export function createBlankProgram(options?: BlankProgramOptions): ProgramDocument {
  const discipline = options?.discipline ?? 'singles'
  const segment = options?.segment ?? 'short'
  const category = options?.category ?? 'junior'
  const gender = options?.gender ?? suggestProgramGender(discipline)
  const season = options?.season ?? DEFAULT_COMPETITION_SEASON

  let doc: ProgramDocument = {
    formatVersion: CURRENT_PROGRAM_FORMAT_VERSION,
    meta: {
      title: options?.title ?? 'Untitled program',
      athleteId: options?.athleteId,
    },
    discipline,
    segment,
    competition: { category, gender, season },
    ruleset: {
      mode: options?.rulesetMode ?? 'auto',
      id: options?.rulesetId,
      sovTableId: options?.sovTableId ?? DEFAULT_SOV_TABLE_ID,
    },
    rink: {
      standard: 'iso_60x30',
      units: 'meters',
      origin: 'center',
      axes: 'x_long_y_short_z_up',
    },
    music: {
      durationSec: options?.durationSec ?? 150,
    },
    events: [],
  }

  doc = applyProgramContextPatch(doc, {
    discipline,
    segment: segment as 'short' | 'free' | 'show',
    category,
    gender: gender as import('../studio/rulesetResolver').ProgramGender,
    season,
    rulesetMode: options?.rulesetMode ?? 'auto',
    rulesetId: options?.rulesetId,
    syncDuration: options?.syncDuration ?? options?.durationSec == null,
  })

  if (options?.durationSec != null) {
    doc = { ...doc, music: { ...doc.music, durationSec: options.durationSec } }
  }

  return normalizeLoadedProgram(syncDocumentRuleset(doc)).program
}

/** Seed competition context from athlete profile when opening a new program. */
export function blankProgramOptionsFromAthlete(
  athlete: AthleteProfile | null | undefined,
  overrides?: BlankProgramOptions,
): BlankProgramOptions {
  const discipline = overrides?.discipline ?? athlete?.discipline ?? 'singles'
  return {
    segment: 'short',
    discipline,
    category:
      overrides?.category ??
      resolveComplianceCategory(athlete ?? null) ??
      suggestCategoryFromAgeGroup(athlete?.ageGroup),
    gender: overrides?.gender ?? suggestProgramGender(discipline),
    season: overrides?.season ?? DEFAULT_COMPETITION_SEASON,
    rulesetMode: 'auto',
    athleteId: overrides?.athleteId ?? athlete?.athleteId,
    ...overrides,
  }
}
