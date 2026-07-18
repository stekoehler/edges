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
}

/** Known ruleset profile ids (from data/manifest.json). */
export const RULESET_OPTIONS = [
  'isu.singles.2025-26.junior.ladies.sp',
] as const

export const AGE_GROUP_OPTIONS = [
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

export interface AthleteProfile {
  athleteId: string
  label: string
  discipline: string
  age?: number
  ageGroup?: string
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
    consent,
  }
}

/** Profile load — keeps consent when valid (demo, local save). */
export function normalizeAthleteProfile(
  raw: Partial<AthleteProfile> & { roster: AthleteProfile['roster'] },
): AthleteProfile {
  const age = raw.age != null && raw.age > 0 ? raw.age : undefined
  return {
    athleteId: raw.athleteId ?? `athlete-${Date.now()}`,
    label: raw.label ?? 'Unnamed athlete',
    discipline: raw.discipline ?? 'singles',
    age,
    ageGroup: raw.ageGroup,
    club: raw.club,
    federation: raw.federation,
    rulesetId: raw.rulesetId ?? RULESET_OPTIONS[0],
    planning: raw.planning,
    roster: {
      jumps: sanitizeJumpRoster((raw.roster.jumps ?? []).map(normalizeRosterEntry)),
      spins: (raw.roster.spins ?? []).map(normalizeRosterEntry).filter((e) => e.enabled !== false),
      steps: (raw.roster.steps ?? []).map(normalizeRosterEntry).filter((e) => e.enabled !== false),
    },
    pcsBaseline: raw.pcsBaseline ?? {
      skatingSkills: 0,
      composition: 0,
      presentation: 0,
      segmentFactor: 1.67,
    },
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
