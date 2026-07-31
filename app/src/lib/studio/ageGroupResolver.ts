/**
 * Three-axis athlete level resolution — jurisdiction + domestic level + ISU category.
 * Catalogues: data/catalogues/age-groups.*.json via manifest.
 */

import manifest from '@data/manifest.json'
import type { AthleteProfile, PcsBaseline } from '../types-athlete'
import { AGE_GROUP_OPTIONS, type AgeGroup } from '../types-athlete'
import type { ProgramDocument } from '../types'

export const JURISDICTION_OPTIONS = [
  'deu',
  'usfs',
  'skate-canada',
  'isu',
  'aut',
  'sui',
  'gbr',
  'fra',
] as const

export type JurisdictionId = (typeof JURISDICTION_OPTIONS)[number]

const JURISDICTION_LABELS: Record<JurisdictionId, string> = {
  deu: 'DEU',
  usfs: 'USFS',
  'skate-canada': 'Skate Canada',
  isu: 'ISU',
  aut: 'AUT',
  sui: 'SUI',
  gbr: 'GBR',
  fra: 'FRA',
}

export function jurisdictionLabel(id: JurisdictionId): string {
  return JURISDICTION_LABELS[id] ?? id.toUpperCase()
}

export type DisciplineTrack = 'singles' | 'pairs' | 'ice_dance'

export interface AgeGroupLevelEntry {
  id: string
  label: string
  discipline: DisciplineTrack
  typicalAge?: string
  pcs?: {
    composition: number
    presentation: number
    skatingSkills: number
  }
  glideSpeedMps?: number
  isuEquivalent?: string | null
  eligibility?: {
    reference?: string
    seasonRule?: string
    byGender?: Record<string, { minAge?: number; maxAge?: number }>
  }
}

export interface AgeGroupsCatalogue {
  catalogueId: string
  jurisdiction: JurisdictionId
  description?: string
  source?: string
  sourceUrl?: string
  levels: AgeGroupLevelEntry[]
}

export interface PcsComponents {
  composition: number
  presentation: number
  skatingSkills: number
}

export type PcsBaselineSource = 'age-preset' | 'manual' | 'mixed' | 'unset'

export interface ResolvedAthleteLevel {
  jurisdiction: JurisdictionId | null
  levelId: string | null
  levelLabel: string | null
  pcs: PcsComponents | null
  glideSpeedMps: number | null
  /** True when preset came from legacy ageGroup field. */
  legacyAgeGroup: AgeGroup | null
}

export interface ResolvedPcsBaseline extends PcsComponents {
  segmentFactor: number
  source: PcsBaselineSource
  levelId: string | null
  levelLabel: string | null
  jurisdiction: JurisdictionId | null
  legacyAgeGroup: AgeGroup | null
}

const AGE_GROUP_MODULES = import.meta.glob('@data/catalogues/age-groups.*.json', {
  eager: true,
  import: 'default',
}) as Record<string, AgeGroupsCatalogue>

const CATALOGUE_BY_JURISDICTION = new Map<JurisdictionId, AgeGroupsCatalogue>()
for (const cat of Object.values(AGE_GROUP_MODULES)) {
  CATALOGUE_BY_JURISDICTION.set(cat.jurisdiction, cat)
}

const ISU_CATALOGUE = CATALOGUE_BY_JURISDICTION.get('isu')

const FEDERATION_TO_JURISDICTION: Record<string, JurisdictionId> = {
  DEU: 'deu',
  USA: 'usfs',
  CAN: 'skate-canada',
  ISU: 'isu',
  AUT: 'aut',
  SUI: 'sui',
  GBR: 'gbr',
  FRA: 'fra',
}

/** Legacy single-dropdown → catalogue location (preserves pre–three-axis PCS). */
const LEGACY_AGE_GROUP_MAP: Partial<
  Record<AgeGroup, { jurisdiction: JurisdictionId; levelId: string }>
> = {
  grassroots: { jurisdiction: 'usfs', levelId: 'grassroots' },
  juvenile: { jurisdiction: 'usfs', levelId: 'juvenile' },
  'pre-novice': { jurisdiction: 'usfs', levelId: 'pre-novice' },
  novice: { jurisdiction: 'usfs', levelId: 'novice' },
  intermediate: { jurisdiction: 'usfs', levelId: 'intermediate' },
  junior: { jurisdiction: 'isu', levelId: 'junior' },
  senior: { jurisdiction: 'isu', levelId: 'senior' },
}

export const SEGMENT_FACTOR_BY_SEGMENT: Record<string, number> = {
  short: 1.0,
  free: 1.67,
  show: 1.0,
}

function isAgeGroup(value: string | undefined): value is AgeGroup {
  return !!value && (AGE_GROUP_OPTIONS as readonly string[]).includes(value)
}

export function normalizeJurisdiction(
  raw?: string | null,
  federation?: string | null,
): JurisdictionId | undefined {
  if (raw) {
    const lower = raw.toLowerCase() as JurisdictionId
    if ((JURISDICTION_OPTIONS as readonly string[]).includes(lower)) return lower
  }
  if (federation && federation in FEDERATION_TO_JURISDICTION) {
    return FEDERATION_TO_JURISDICTION[federation]
  }
  return undefined
}

function disciplineTrack(profile: AthleteProfile | null): DisciplineTrack {
  const d = profile?.discipline
  if (d === 'pairs' || d === 'ice_dance') return d
  return 'singles'
}

function findLevel(
  catalogue: AgeGroupsCatalogue | undefined,
  levelId: string,
  discipline: DisciplineTrack,
): AgeGroupLevelEntry | undefined {
  if (!catalogue) return undefined
  const exact = catalogue.levels.find((l) => l.id === levelId && l.discipline === discipline)
  if (exact) return exact
  return catalogue.levels.find((l) => l.id === levelId)
}

function findIsuLevel(levelId: string, discipline: DisciplineTrack): AgeGroupLevelEntry | undefined {
  return findLevel(ISU_CATALOGUE, levelId, discipline)
}

function presetFromLevel(entry: AgeGroupLevelEntry | undefined): ResolvedAthleteLevel | null {
  if (!entry?.pcs) return null
  return {
    jurisdiction: null,
    levelId: entry.id,
    levelLabel: entry.label,
    pcs: { ...entry.pcs },
    glideSpeedMps: entry.glideSpeedMps ?? null,
    legacyAgeGroup: null,
  }
}

/** Resolve planning preset from three axes (+ legacy ageGroup fallback). */
export function resolveAthleteLevel(profile: AthleteProfile | null): ResolvedAthleteLevel | null {
  if (!profile) return null

  const discipline = disciplineTrack(profile)
  const jurisdiction =
    normalizeJurisdiction(profile.jurisdiction, profile.federation) ?? undefined

  // ISU category wins when set (even if domestic level also present).
  if (profile.isuCategory) {
    const entry = findIsuLevel(profile.isuCategory, discipline)
    const preset = presetFromLevel(entry)
    if (preset) {
      return { ...preset, jurisdiction: 'isu' }
    }
  }

  if (profile.domesticLevel && jurisdiction) {
    const domestic = CATALOGUE_BY_JURISDICTION.get(jurisdiction)
    const entry = findLevel(domestic, profile.domesticLevel, discipline)
    if (entry?.pcs) {
      return {
        jurisdiction,
        levelId: entry.id,
        levelLabel: entry.label,
        pcs: { ...entry.pcs },
        glideSpeedMps: entry.glideSpeedMps ?? null,
        legacyAgeGroup: null,
      }
    }
    if (entry?.isuEquivalent) {
      const isuEntry = findIsuLevel(entry.isuEquivalent, discipline)
      const preset = presetFromLevel(isuEntry)
      if (preset) {
        return { ...preset, jurisdiction }
      }
    }
  }

  if (isAgeGroup(profile.ageGroup)) {
    const legacy = LEGACY_AGE_GROUP_MAP[profile.ageGroup]
    if (legacy) {
      const cat = CATALOGUE_BY_JURISDICTION.get(legacy.jurisdiction)
      const entry = findLevel(cat, legacy.levelId, discipline)
      const preset = presetFromLevel(entry)
      if (preset) {
        return {
          ...preset,
          jurisdiction: legacy.jurisdiction,
          legacyAgeGroup: profile.ageGroup,
        }
      }
    }
  }

  return null
}

export function segmentFactorForSegment(segment?: ProgramDocument['segment']): number {
  if (!segment) return SEGMENT_FACTOR_BY_SEGMENT.short
  return SEGMENT_FACTOR_BY_SEGMENT[segment] ?? SEGMENT_FACTOR_BY_SEGMENT.short
}

export function resolvePcsBaseline(
  profile: AthleteProfile | null,
  segment?: ProgramDocument['segment'],
): ResolvedPcsBaseline {
  const manual: PcsBaseline = profile?.pcsBaseline ?? {}
  const preset = resolveAthleteLevel(profile)

  const fields: (keyof PcsComponents)[] = ['composition', 'presentation', 'skatingSkills']
  let manualCount = 0
  const components = {} as PcsComponents

  for (const key of fields) {
    const v = manual[key]
    if (v != null && Number.isFinite(v)) {
      components[key] = v
      manualCount++
    } else if (preset?.pcs) {
      components[key] = preset.pcs[key]
    } else {
      components[key] = 0
    }
  }

  let source: PcsBaselineSource = 'unset'
  if (manualCount === fields.length) {
    source = 'manual'
  } else if (manualCount > 0) {
    source = 'mixed'
  } else if (preset?.pcs) {
    source = 'age-preset'
  }

  const segmentFactor =
    manual.segmentFactor != null && Number.isFinite(manual.segmentFactor)
      ? manual.segmentFactor
      : segmentFactorForSegment(segment)

  if (manual.segmentFactor != null && source === 'age-preset') {
    source = 'mixed'
  } else if (manual.segmentFactor != null && source === 'manual') {
    source = 'manual'
  }

  return {
    ...components,
    segmentFactor,
    source,
    levelId: preset?.levelId ?? null,
    levelLabel: preset?.levelLabel ?? null,
    jurisdiction: preset?.jurisdiction ?? null,
    legacyAgeGroup: preset?.legacyAgeGroup ?? null,
  }
}

export function plannedPcsTotal(baseline: ResolvedPcsBaseline): number {
  const sum = baseline.composition + baseline.presentation + baseline.skatingSkills
  return Math.round(sum * baseline.segmentFactor * 100) / 100
}

export function displayPcsBaseline(
  profile: AthleteProfile | null,
  segment?: ProgramDocument['segment'],
): PcsBaseline & {
  source: PcsBaselineSource
  levelLabel: string | null
} {
  const resolved = resolvePcsBaseline(profile, segment)
  return {
    composition: resolved.composition,
    presentation: resolved.presentation,
    skatingSkills: resolved.skatingSkills,
    segmentFactor: resolved.segmentFactor,
    source: resolved.source,
    levelLabel: resolved.levelLabel,
  }
}

export function resolveGlideSpeedMps(profile: AthleteProfile | null): number {
  const planning = profile?.planning
  if (planning?.glideSpeedPreset === 'custom') {
    const custom = planning.glideSpeedMps
    if (custom != null && custom > 0) return custom
  }

  // ISU category wins over explicit legacy glide presets (same precedence as PCS).
  if (profile?.isuCategory) {
    const isuPreset = resolveAthleteLevel(profile)
    if (isuPreset?.glideSpeedMps) return isuPreset.glideSpeedMps
  }

  if (
    planning?.glideSpeedPreset &&
    planning.glideSpeedPreset !== 'auto' &&
    planning.glideSpeedPreset !== 'custom'
  ) {
    const legacy = LEGACY_AGE_GROUP_MAP[planning.glideSpeedPreset as AgeGroup]
    if (legacy) {
      const cat = CATALOGUE_BY_JURISDICTION.get(legacy.jurisdiction)
      const entry = findLevel(cat, legacy.levelId, disciplineTrack(profile))
      if (entry?.glideSpeedMps) return entry.glideSpeedMps
    }
  }

  const preset = resolveAthleteLevel(profile)
  if (preset?.glideSpeedMps) return preset.glideSpeedMps

  return 5.0
}

export function listAgeGroupCatalogueIds(): string[] {
  const m = manifest as { catalogues?: Record<string, string> }
  return Object.keys(m.catalogues ?? {}).filter((id) => id.startsWith('chorecode.age-groups.'))
}

export function listLevelsForJurisdiction(jurisdiction: JurisdictionId): AgeGroupLevelEntry[] {
  return CATALOGUE_BY_JURISDICTION.get(jurisdiction)?.levels ?? []
}

export function federationToJurisdiction(federation?: string | null): JurisdictionId | undefined {
  if (!federation) return undefined
  return FEDERATION_TO_JURISDICTION[federation]
}

export function levelsForAthlete(profile: AthleteProfile | null): AgeGroupLevelEntry[] {
  const jurisdiction = normalizeJurisdiction(profile?.jurisdiction, profile?.federation)
  if (!jurisdiction) return []
  const discipline = disciplineTrack(profile)
  return listLevelsForJurisdiction(jurisdiction).filter(
    (l) => l.discipline === discipline || l.discipline === 'singles',
  )
}

export function isuCategoryOptions(): AgeGroupLevelEntry[] {
  return listLevelsForJurisdiction('isu')
}

/** Profile `competition.category` axis values (requirements profile matching). */
const COMPLIANCE_CATEGORY_IDS = new Set([
  'grassroots',
  'juvenile',
  'pre-novice',
  'novice',
  'intermediate',
  'basic-novice',
  'intermediate-novice',
  'advanced-novice',
  'junior',
  'senior',
])

function mapLevelIdToComplianceCategory(levelId: string): string | null {
  if (COMPLIANCE_CATEGORY_IDS.has(levelId)) return levelId
  return null
}

/**
 * Derive requirements-profile category from athlete level axes.
 * Same precedence as PCS: ISU category → domestic (+ isuEquivalent) → legacy ageGroup.
 */
export function resolveComplianceCategory(profile: AthleteProfile | null): string | null {
  if (!profile) return null

  const discipline = disciplineTrack(profile)

  if (profile.isuCategory) {
    return mapLevelIdToComplianceCategory(profile.isuCategory)
  }

  const jurisdiction = normalizeJurisdiction(profile.jurisdiction, profile.federation)
  if (profile.domesticLevel && jurisdiction) {
    const entry = findLevel(CATALOGUE_BY_JURISDICTION.get(jurisdiction), profile.domesticLevel, discipline)
    if (entry) {
      if (entry.isuEquivalent) {
        return mapLevelIdToComplianceCategory(entry.isuEquivalent)
      }
      return mapLevelIdToComplianceCategory(entry.id)
    }
  }

  if (isAgeGroup(profile.ageGroup)) {
    const legacy = LEGACY_AGE_GROUP_MAP[profile.ageGroup]
    if (legacy) {
      return mapLevelIdToComplianceCategory(legacy.levelId)
    }
  }

  return null
}
