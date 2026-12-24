/** Athlete roster profile — feeds element picker in Studio. */

import { normalizeConsent, type AthleteConsent } from './governance/consent'
import { sanitizeJumpRoster } from './studio/jumpRoster'

export type { AthleteConsent } from './governance/consent'

export type EstimateConfidence =
  | 'assumption'
  | 'single-sample'
  | 'multi-sample'
  | 'multi-sample-stale'

export interface Estimate {
  value: number
  source?: string
  confidence?: EstimateConfidence
  n?: number
  asOf?: string
}

export interface OutcomeDistribution {
  clean?: number | Estimate
  quarter?: number | Estimate
  under?: number | Estimate
  downgrade?: number | Estimate
  fall?: number | Estimate
}

export interface RosterEntry {
  code: string
  /** Observed clean-execution probability (0–1). */
  successRate?: number
  /** @deprecated Import alias — normalized to successRate. */
  landRate?: number
  enabled?: boolean
  /** v0.3 — full outcome distribution for EV model. */
  outcomeDistribution?: OutcomeDistribution
  expectedGOE?: number | Estimate
  manualOverride?: boolean
}

export interface PcsBaseline {
  skatingSkills?: number
  composition?: number
  presentation?: number
  segmentFactor?: number
}

export interface AthleteProvenance {
  primarySource?: string
  /** @deprecated Replaced by provenance.consent — normalized on load. */
  consentScope?: 'own-athlete' | 'athlete-consented' | 'public-analysis-only'
  /** Binary gate for personalization; absent ⇒ none. */
  consent?: AthleteConsent
  lastUpdated?: string
  /** Fingerprints of scoresheets already counted in the roster — no names, see `scoresheetFingerprint`. */
  importedScoresheets?: string[]
}

/** @deprecated Program-level — use program.competition + ruleset resolver. Kept for import migration. */
export const RULESET_OPTIONS = [
  'isu.singles.2025-26.junior.ladies.sp',
] as const

export const AGE_GROUP_OPTIONS = [
  'grassroots',
  'juvenile',
  'pre-novice',
  'novice',
  'intermediate',
  'junior',
  'senior',
] as const

export type AgeGroup = (typeof AGE_GROUP_OPTIONS)[number]

export type GlideSpeedPreset = 'auto' | 'custom' | AgeGroup

export interface AthletePlanning {
  /** Auto uses age group; named preset locks a tier; custom uses glideSpeedMps. */
  glideSpeedPreset?: GlideSpeedPreset
  glideSpeedMps?: number
  /** Default success rate (0–1) applied when adding roster cells. */
  defaultSuccessRate?: number
  /** Optimizer / planning floor — reject programs below this stretch index (0 = off). */
  minStretchIndex?: number
  /** Minimum dwell fraction per visited zone (0 = off). */
  minZoneFraction?: number
}

export const FEDERATION_OPTIONS = ['ISU', 'DEU', 'AUT', 'SUI', 'USA', 'CAN', 'GBR', 'FRA'] as const

export type JurisdictionId =
  | 'deu'
  | 'usfs'
  | 'skate-canada'
  | 'isu'
  | 'aut'
  | 'sui'
  | 'gbr'
  | 'fra'

export type IsuCategoryId =
  | 'basic-novice'
  | 'intermediate-novice'
  | 'advanced-novice'
  | 'junior'
  | 'senior'

/** Minimum skater age (years) accepted in profile identity fields. */
export const MIN_ATHLETE_AGE = 5
export const MAX_ATHLETE_AGE = 99

export function normalizeAthleteAge(raw: unknown): number | undefined {
  const n = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(n)) return undefined
  const rounded = Math.round(n)
  if (rounded < MIN_ATHLETE_AGE || rounded > MAX_ATHLETE_AGE) return undefined
  return rounded
}

export interface AthleteProfile {
  athleteId: string
  label: string
  discipline: string
  age?: number
  /** @deprecated Display / legacy — use jurisdiction + domesticLevel + isuCategory. */
  ageGroup?: string
  /** Ruleset family — drives domestic level catalogue. */
  jurisdiction?: JurisdictionId
  /** Id within jurisdiction catalogue (e.g. novice-u10, grassroots). */
  domesticLevel?: string
  /** ISU track category — wins for PCS when set alongside domesticLevel. */
  isuCategory?: IsuCategoryId | string
  club?: string
  federation?: string
  rulesetId?: string
  planning?: AthletePlanning
  roster: {
    jumps: RosterEntry[]
    spins: RosterEntry[]
    steps: RosterEntry[]
  }
  pcsBaseline?: PcsBaseline
  provenance?: AthleteProvenance
}

export function normalizeRosterEntry(e: RosterEntry): RosterEntry {
  const successRate = e.successRate ?? e.landRate
  const { landRate: _legacy, ...rest } = e
  return {
    ...rest,
    ...(successRate != null ? { successRate } : {}),
    enabled: e.enabled !== false,
  }
}

export function enabledCodes(entries: RosterEntry[]): string[] {
  return entries.filter((e) => e.enabled !== false).map((e) => e.code)
}

function normalizeProvenance(
  raw: AthleteProvenance | undefined,
  opts?: { preserveConsent?: boolean },
): AthleteProvenance {
  const primarySource = raw?.primarySource ?? 'coach-manual'
  const lastUpdated = raw?.lastUpdated
  let consent = normalizeConsent(raw?.consent)
  if (!opts?.preserveConsent && consent.status !== 'granted' && raw?.consentScope === 'own-athlete') {
    // Legacy local profiles: own-athlete scope did not carry attestation — treat as none.
    consent = { status: 'none' }
  }
  return {
    primarySource,
    ...(lastUpdated ? { lastUpdated } : {}),
    ...(raw?.importedScoresheets?.length ? { importedScoresheets: raw.importedScoresheets } : {}),
    consent,
  }
}

/** Profile load — keeps consent when valid (demo, local save). */
export function normalizeAthleteProfile(
  raw: Partial<AthleteProfile> & { roster: AthleteProfile['roster'] },
): AthleteProfile {
  const age = normalizeAthleteAge(raw.age)
  return {
    athleteId: raw.athleteId ?? `athlete-${Date.now()}`,
    label: raw.label ?? 'Unnamed athlete',
    discipline: raw.discipline ?? 'singles',
    age,
    ageGroup: raw.ageGroup,
    jurisdiction: raw.jurisdiction,
    domesticLevel: raw.domesticLevel,
    isuCategory: raw.isuCategory,
    club: raw.club,
    federation: raw.federation,
    rulesetId: raw.rulesetId,
    planning: raw.planning,
    roster: {
      jumps: sanitizeJumpRoster((raw.roster.jumps ?? []).map(normalizeRosterEntry)),
      spins: (raw.roster.spins ?? []).map(normalizeRosterEntry).filter((e) => e.enabled !== false),
      steps: (raw.roster.steps ?? []).map(normalizeRosterEntry).filter((e) => e.enabled !== false),
    },
    pcsBaseline: raw.pcsBaseline ?? {},
    provenance: normalizeProvenance(raw.provenance, { preserveConsent: true }),
  }
}

/** Import path — consent stripped; coach must attest in the same flow. */
export function normalizeImportedAthleteProfile(
  raw: Partial<AthleteProfile> & { roster: AthleteProfile['roster'] },
): AthleteProfile {
  const profile = normalizeAthleteProfile(raw)
  return {
    ...profile,
    provenance: {
      ...profile.provenance,
      consent: { status: 'none' },
    },
  }
}
