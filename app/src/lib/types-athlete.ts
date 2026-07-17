/** Athlete roster profile — feeds element picker in Studio. */

export interface RosterEntry {
  code: string
  landRate?: number
  enabled?: boolean
}

export interface PcsBaseline {
  skatingSkills?: number
  composition?: number
  presentation?: number
  segmentFactor?: number
}

export interface AthleteProvenance {
  primarySource?: string
  consentScope?: 'own-athlete' | 'athlete-consented' | 'public-analysis-only'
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
  roster: {
    jumps: RosterEntry[]
    spins: RosterEntry[]
    steps: RosterEntry[]
  }
  pcsBaseline?: PcsBaseline
  provenance?: AthleteProvenance
}

export function normalizeRosterEntry(e: RosterEntry): RosterEntry {
  return { ...e, enabled: e.enabled !== false }
}

export function enabledCodes(entries: RosterEntry[]): string[] {
  return entries.filter((e) => e.enabled !== false).map((e) => e.code)
}

export function normalizeAthleteProfile(raw: Partial<AthleteProfile> & { roster: AthleteProfile['roster'] }): AthleteProfile {
  return {
    athleteId: raw.athleteId ?? `athlete-${Date.now()}`,
    label: raw.label ?? 'Unnamed athlete',
    discipline: raw.discipline ?? 'singles',
    age: raw.age,
    ageGroup: raw.ageGroup,
    club: raw.club,
    federation: raw.federation,
    rulesetId: raw.rulesetId ?? RULESET_OPTIONS[0],
    roster: {
      jumps: (raw.roster.jumps ?? []).map(normalizeRosterEntry),
      spins: (raw.roster.spins ?? []).map(normalizeRosterEntry),
      steps: (raw.roster.steps ?? []).map(normalizeRosterEntry),
    },
    pcsBaseline: raw.pcsBaseline ?? {
      skatingSkills: 0,
      composition: 0,
      presentation: 0,
      segmentFactor: 1.67,
    },
    provenance: raw.provenance ?? { consentScope: 'own-athlete', primarySource: 'coach-manual' },
  }
}
