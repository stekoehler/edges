/** PCS planning defaults by age group — assumptions until jurisdiction catalogues land. */

import type { AthleteProfile, PcsBaseline } from '../types-athlete'
import { AGE_GROUP_OPTIONS, type AgeGroup } from '../types-athlete'
import type { ProgramDocument } from '../types'

export interface PcsComponents {
  composition: number
  presentation: number
  skatingSkills: number
}

export type PcsBaselineSource = 'age-group' | 'manual' | 'mixed'

export interface ResolvedPcsBaseline extends PcsComponents {
  segmentFactor: number
  source: PcsBaselineSource
  ageGroup: AgeGroup | null
}

/** Typical component marks (0.25–10) for planning — see docs/AGE_GROUPS_AND_PCS.md */
export const PCS_BY_AGE_GROUP: Record<AgeGroup, PcsComponents> = {
  grassroots: { composition: 2.5, presentation: 2.25, skatingSkills: 2.5 },
  juvenile: { composition: 4.25, presentation: 4.0, skatingSkills: 4.25 },
  'pre-novice': { composition: 4.5, presentation: 4.25, skatingSkills: 4.5 },
  novice: { composition: 5.25, presentation: 5.0, skatingSkills: 5.25 },
  intermediate: { composition: 5.75, presentation: 5.5, skatingSkills: 5.75 },
  junior: { composition: 6.75, presentation: 6.5, skatingSkills: 6.75 },
  senior: { composition: 7.5, presentation: 7.25, skatingSkills: 7.5 },
}

export const SEGMENT_FACTOR_BY_SEGMENT: Record<string, number> = {
  short: 1.0,
  free: 1.67,
  show: 1.0,
}

const DEFAULT_AGE_GROUP: AgeGroup = 'junior'

function isAgeGroup(value: string | undefined): value is AgeGroup {
  return !!value && (AGE_GROUP_OPTIONS as readonly string[]).includes(value)
}

export function segmentFactorForSegment(segment?: ProgramDocument['segment']): number {
  if (!segment) return SEGMENT_FACTOR_BY_SEGMENT.short
  return SEGMENT_FACTOR_BY_SEGMENT[segment] ?? SEGMENT_FACTOR_BY_SEGMENT.short
}

export function resolvePcsBaseline(
  profile: AthleteProfile | null,
  segment?: ProgramDocument['segment'],
): ResolvedPcsBaseline {
  const ageGroup = isAgeGroup(profile?.ageGroup) ? profile.ageGroup : null
  const ageDefaults = PCS_BY_AGE_GROUP[ageGroup ?? DEFAULT_AGE_GROUP]
  const manual = profile?.pcsBaseline ?? {}

  const fields: (keyof PcsComponents)[] = ['composition', 'presentation', 'skatingSkills']
  let manualCount = 0
  const components = {} as PcsComponents
  for (const key of fields) {
    const v = manual[key]
    if (v != null && Number.isFinite(v)) {
      components[key] = v
      manualCount++
    } else {
      components[key] = ageDefaults[key]
    }
  }

  let source: PcsBaselineSource = 'age-group'
  if (manualCount === fields.length) source = 'manual'
  else if (manualCount > 0) source = 'mixed'

  const segmentFactor =
    manual.segmentFactor != null && Number.isFinite(manual.segmentFactor)
      ? manual.segmentFactor
      : segmentFactorForSegment(segment)

  return {
    ...components,
    segmentFactor,
    source: manual.segmentFactor != null ? (source === 'age-group' ? 'mixed' : source) : source,
    ageGroup,
  }
}

export function plannedPcsTotal(baseline: ResolvedPcsBaseline): number {
  const sum =
    baseline.composition + baseline.presentation + baseline.skatingSkills
  return Math.round(sum * baseline.segmentFactor * 100) / 100
}

/** Merge age defaults into profile PCS fields for display (non-destructive). */
export function displayPcsBaseline(
  profile: AthleteProfile | null,
  segment?: ProgramDocument['segment'],
): PcsBaseline & { source: PcsBaselineSource } {
  const resolved = resolvePcsBaseline(profile, segment)
  return {
    composition: resolved.composition,
    presentation: resolved.presentation,
    skatingSkills: resolved.skatingSkills,
    segmentFactor: resolved.segmentFactor,
    source: resolved.source,
  }
}
