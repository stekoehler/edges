/**
 * Three-axis athlete level resolution — jurisdiction + domestic level + ISU category.
 * Catalogues: data/catalogues/age-groups.*.json via manifest.
 */

import { roundPoints } from '../engine/roundPoints'
import { profileGenderFromProgram, readStoredProgramGender } from './rulesetResolver'
import manifest from '@data/manifest.json'
import type { AthleteProfile, PcsBaseline } from '../types-athlete'
import { AGE_GROUP_OPTIONS, type AgeGroup } from '../types-athlete'
import type { ProgramDocument, ProgramPcsSnapshot } from '../types'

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
  /** Program component factor by segment, then by competition gender. */
  pcsFactors?: Record<string, Record<string, number>>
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

export type PcsBaselineSource =
  | 'age-preset'
  | 'manual'
  | 'mixed'
  | 'unset'
  /** Carried forward from a transported snapshot (program.meta.pcs) — no live athlete. */
  | 'transported'
  /** No athlete and no transported snapshot — derived from the program's own compliance category. */
  | 'compliance-default'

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

/** Used where no published factor is on file (domestic levels, unknown category). */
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

/** ISU category lookup, independent of a full athlete profile — used for the athlete-less
 * document fallback (a program's own stored competition.category) as well as by
 * `resolveAthleteLevel` below. */
function presetFromIsuCategory(
  category: string | null | undefined,
  discipline: DisciplineTrack,
): ResolvedAthleteLevel | null {
  if (!category) return null
  const preset = presetFromLevel(findIsuLevel(category, discipline))
  return preset ? { ...preset, jurisdiction: 'isu' } : null
}

/** Discipline track from a document's own `discipline` field (not an athlete profile). */
function documentDisciplineTrack(doc: ProgramDocument | null | undefined): DisciplineTrack {
  const d = doc?.discipline
  if (d === 'pairs' || d === 'ice_dance') return d
  return 'singles'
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
    const preset = presetFromIsuCategory(profile.isuCategory, discipline)
    if (preset) return preset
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

/** Category and gender as set on the program, else as spelled in its ruleset id. */
function competitionAxes(doc: ProgramDocument | null): { category?: string; gender?: string } {
  // e.g. isu.singles.2026-27.junior.ladies.sp
  const [, , , category, gender] = doc?.ruleset?.id?.split('.') ?? []
  return {
    category: doc?.competition?.category ?? category,
    gender: doc?.competition?.gender ?? gender,
  }
}

function publishedSegmentFactor(doc: ProgramDocument | null): number | undefined {
  const { category, gender } = competitionAxes(doc)
  if (!category || !gender) return undefined
  const discipline = documentDisciplineTrack(doc)
  // Programs store female/male; the catalogue is keyed ladies/men like the rule profiles.
  const key = profileGenderFromProgram(discipline, readStoredProgramGender(discipline, gender))
  return findIsuLevel(category, discipline)?.pcsFactors?.[doc?.segment ?? 'short']?.[key]
}

/** PCS factor for this program: ISU-published where there is one, else the segment default. */
export function segmentFactorForProgram(doc: ProgramDocument | null): number {
  return publishedSegmentFactor(doc) ?? segmentFactorForSegment(doc?.segment)
}

export function resolvePcsBaseline(
  profile: AthleteProfile | null,
  segment?: ProgramDocument['segment'],
  defaultFactor = segmentFactorForSegment(segment),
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
      : defaultFactor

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

/**
 * PCS baseline for a program with a live-athlete → transported → compliance-default
 * fallback chain, so a coach-stripped handoff never collapses PCS to zero. A live
 * `profile` always wins (most accurate); `doc.meta.pcs` is a snapshot captured at a prior
 * export/save; the final tier derives a default from the program's own stored
 * competition category, no athlete involved at all.
 */
export function resolveProgramPcsBaseline(
  doc: ProgramDocument | null,
  profile: AthleteProfile | null,
): ResolvedPcsBaseline {
  const segment = doc?.segment
  if (profile) {
    return resolvePcsBaseline(profile, segment, segmentFactorForProgram(doc))
  }

  const transported = doc?.meta?.pcs
  if (transported) {
    return {
      composition: transported.composition,
      presentation: transported.presentation,
      skatingSkills: transported.skatingSkills,
      // Files saved before men's and women's factors existed carry the old default, which was
      // never right for a level that has a published factor. A factor the coach set is kept.
      segmentFactor:
        transported.segmentFactor === segmentFactorForSegment(segment)
          ? segmentFactorForProgram(doc)
          : transported.segmentFactor,
      source: 'transported',
      levelId: null,
      levelLabel: null,
      jurisdiction: null,
      legacyAgeGroup: null,
    }
  }

  const preset = presetFromIsuCategory(doc?.competition?.category, documentDisciplineTrack(doc))
  const components = preset?.pcs ?? { composition: 0, presentation: 0, skatingSkills: 0 }
  return {
    ...components,
    segmentFactor: segmentFactorForProgram(doc),
    source: preset ? 'compliance-default' : 'unset',
    levelId: preset?.levelId ?? null,
    levelLabel: preset?.levelLabel ?? null,
    jurisdiction: preset?.jurisdiction ?? null,
    legacyAgeGroup: null,
  }
}

/** Snapshot the current PCS baseline (from a live athlete) for transport through export. */
export function capturePcsSnapshot(
  profile: AthleteProfile,
  doc: ProgramDocument | null,
): ProgramPcsSnapshot {
  const baseline = resolvePcsBaseline(profile, doc?.segment, segmentFactorForProgram(doc))
  return {
    composition: baseline.composition,
    presentation: baseline.presentation,
    skatingSkills: baseline.skatingSkills,
    segmentFactor: baseline.segmentFactor,
    capturedAtUtc: new Date().toISOString(),
    sourceAthleteId: profile.athleteId,
  }
}

export function plannedPcsTotal(baseline: ResolvedPcsBaseline): number {
  // Rule 353 1.m): each component is factored and rounded before they are added.
  const { composition, presentation, skatingSkills, segmentFactor } = baseline
  const total = [composition, presentation, skatingSkills].reduce(
    (sum, mark) => sum + roundPoints(mark * segmentFactor),
    0,
  )
  return roundPoints(total)
}

export function displayPcsBaseline(
  profile: AthleteProfile | null,
  segment?: ProgramDocument['segment'],
  defaultFactor?: number,
): PcsBaseline & {
  source: PcsBaselineSource
  levelLabel: string | null
} {
  const resolved = resolvePcsBaseline(profile, segment, defaultFactor)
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
