import manifest from '@data/manifest.json'
import type { ProfileReview } from '../compliance/profileReview'
import type { ProgramDocument } from '../types'

export type RequirementsProfileStatus = 'official' | 'community' | 'derived' | 'local'

export type JumpCombinationPattern =
  | 'double+double'
  | 'double+triple'
  | 'triple+triple'
  | 'quad+double'
  | 'quad+triple'

export interface RequirementsProfile {
  profileId: string
  version: string
  status: RequirementsProfileStatus
  /** Citation / provenance for humans and profile picker (Stage 2). */
  source: string
  /** Axes for auto-matching — must align with program.competition + segment + discipline. */
  discipline?: string
  segment?: string
  category?: string
  gender?: string
  season?: string
  /** SOV catalogue id when this profile is selected. */
  sovTableId?: string
  durationSec: { target: number; toleranceSec: number }
  jumps?: {
    passes?: number
    /** `passes` is a ceiling (free skate), not an exact count (short program). */
    passesAreMaximum?: boolean
    boxes?: number
    boxBlockingRule?: string
    /** `soloCodes`: one of these must stand alone as its own element (Rule 611 a). */
    requiredAxel?: { code?: string; axelType?: boolean; soloCodes?: string[]; note?: string }
    /** The prescribed solo jump beside the Axel (Rule 611 b): exact codes, or any jump of these rotations. */
    soloJump?: { codes?: string[]; rotations?: number[]; note?: string }
    soloNonAxel?: { min?: number; note?: string }
    combination?: {
      count: number
      allowTwoDoubles?: boolean
      legs?: number
      /** Rotations of the two jumps, in either order. */
      patterns?: JumpCombinationPattern[]
      secondJump?: { type?: string; minRot?: number; maxRot?: number }
      forbidRepeatOf?: ('requiredAxel' | 'soloNonAxel')[]
      forbidTypes?: string[]
      note?: string
    }
    varietyBonus?: {
      points?: number
      types?: string[]
      note?: string
    }
    layout?: {
      /** Alternatives are ceilings ("up to two"), not exact counts. */
      upTo?: boolean
      alternatives?: {
        combos: number
        sequences: number
        comboWithoutEuler?: boolean
      }[]
    }
    sequence?: {
      legs?: { min?: number; max?: number }
      axelPositions?: number[]
      maxLegsWhenPairedWithThree?: number
    }
    comboLegs?: { min?: number; max?: number }
    euler?: {
      maxPerProgram?: number
      excludedFromLegCount?: boolean
      forbidInSpCombo?: boolean
    }
    repeatCaps?: {
      maxRotations?: number
      forbidQuadruple?: boolean
      basicRepeat?: { oneSingle?: number; oneDouble?: number }
      maxPerType?: number
      maxExecutionsSameJump?: number
      /** Lowest rotation `maxExecutionsSameJump` applies to; absent = every jump. */
      maxExecutionsMinRotations?: number
      /** How many different triple-or-higher jumps may be done twice, and how many of those quads or quints. */
      maxRepeatedTriplesUp?: number
      maxRepeatedQuadsUp?: number
      forbidQuintInMulti?: boolean
      tripleRepeatInMulti?: number
    }
    /** Rule 353: the last N jump elements started in the second half; base value × factor. */
    secondHalfBonus?: { factor: number; lastElements: number }
    /** Rule 612: second execution of the same jump when both are solo; base value × factor. */
    repeatedSolo?: { factor: number; minRotations: number }
    achievementBonus?: {
      maxTotal?: number
      orderMatters?: boolean
      slots?: {
        id: string
        points?: number
        maxAwards?: number
        distinctBy?: 'type'
        match?: { type?: string; rotations?: number; minRotations?: number }
      }[]
      note?: string
    }
  }
  spins?: {
    count?: number
    distinctAbbrev?: boolean
    requirements?: {
      id: string
      must?: string
      note?: string
      match?: {
        op: 'prefix' | 'contains' | 'abbrev_not_prefix' | 'abbrev_in'
        value?: string
        values?: string[]
      }
    }[]
    /** Requirement ids whose spins must end in different basic positions. */
    differentPositions?: string[]
  }
  sequences?: {
    stepSequence?: {
      count?: number
      max?: number
      note?: string
      requiredTurnPresets?: string[]
      coverage?: 'allInOne' | 'acrossSequences'
    }
    choreoSequence?: { count?: number; max?: number; note?: string }
  }
  notPermitted?: { choreoSequence?: boolean; stepSequence?: boolean; note?: string }
  /** Pairs / generic scored-element slots (type → minimum count). */
  elements?: {
    passes?: number
    typeMins?: Record<string, number>
  }
  /** Human-readable SP prescriptions (ISU Rule 620) — not evaluated by checker. */
  requiredElements?: string[]
  /** Human-readable FS well-balanced caps (ISU Rule 621) — not evaluated by checker. */
  wellBalanced?: string[]
  /** Maintainer sign-off — may also live in localStorage until exported to profile JSON. */
  review?: ProfileReview
}

export interface LevelledElement {
  code: string
  name?: string
  levels: Record<string, number>
  /** Fixed points per GOE step (choreographic elements); otherwise 10% of base value. */
  goeStep?: number
}

export interface ElementsCatalogue {
  jumps: {
    code: string
    name?: string
    baseValue: number
    revolutions: number
    /** Set only where a downgraded jump isn't worth the same jump with one revolution less. */
    downgradedValue?: number
  }[]
  spins: LevelledElement[]
  sequences: LevelledElement[]
}

export interface TurnStepEntry {
  code: string
  name: string
  family: 'turn' | 'step'
  difficult: boolean
  changesFoot: boolean
  changesDirection: boolean
  changesEdge: boolean
  notes?: string
}

export interface TurnsCatalogue {
  catalogueVersion: string
  turns: TurnStepEntry[]
  steps: TurnStepEntry[]
  stepSequenceRules?: {
    difficultTurns: string[]
    difficultSteps: string[]
    minDifficultForFullLevel: number
  }
}

type Manifest = {
  profiles: Record<string, string>
  catalogues: Record<string, string>
  defaults: { sovTableId: string; turnsCatalogueId?: string; expressionsCatalogueId?: string }
}

const m = manifest as Manifest

const profileModules = import.meta.glob('@data/profiles/profile.*.json', {
  eager: true,
  import: 'default',
}) as Record<string, RequirementsProfile>

const catalogueModules = import.meta.glob('@data/catalogues/catalogue.elements.*.json', {
  eager: true,
  import: 'default',
}) as Record<string, ElementsCatalogue>

const turnsCatalogueModules = import.meta.glob('@data/catalogues/catalogue.turns-steps.*.json', {
  eager: true,
  import: 'default',
}) as Record<string, TurnsCatalogue>

const physicsModules = import.meta.glob('@data/catalogues/metadata.physics.*.json', {
  eager: true,
  import: 'default',
}) as Record<string, import('../studio/placementPhysics').PhysicsTier1>

function moduleByRelativePath(relative: string): unknown | null {
  const suffix = relative.replace(/^\/+/, '')
  const pools = {
    ...profileModules,
    ...catalogueModules,
    ...turnsCatalogueModules,
    ...physicsModules,
  }
  for (const [path, mod] of Object.entries(pools)) {
    if (path.endsWith(suffix) || path.includes(`/${suffix}`)) return mod
  }
  return null
}

export function rulesetIdForDocument(doc: ProgramDocument): string | undefined {
  return doc.ruleset?.id
}

export function sovTableIdForDocument(doc: ProgramDocument): string {
  return doc.ruleset?.sovTableId ?? m.defaults.sovTableId
}

export function resolveProfile(doc: ProgramDocument): RequirementsProfile | null {
  const id = rulesetIdForDocument(doc)
  if (!id) return null
  return loadRequirementsProfile(id)
}

export function listRequirementsProfileIds(): string[] {
  return Object.keys(m.profiles).sort()
}

export function loadRequirementsProfile(id: string): RequirementsProfile | null {
  const rel = m.profiles[id]
  if (!rel) return null
  const prof = moduleByRelativePath(rel) as RequirementsProfile | null
  if (!prof || prof.profileId !== id) return null
  return prof
}

export function listRequirementsProfiles(): RequirementsProfile[] {
  return listRequirementsProfileIds()
    .map((id) => loadRequirementsProfile(id))
    .filter((p): p is RequirementsProfile => p != null)
}

export function resolveElementsCatalogue(doc: ProgramDocument): ElementsCatalogue | null {
  const sid = sovTableIdForDocument(doc)
  const rel = m.catalogues[sid]
  if (!rel) return null
  return (moduleByRelativePath(rel) as ElementsCatalogue) ?? null
}

export function resolveTurnsCatalogue(catalogueId?: string): TurnsCatalogue | null {
  const id = catalogueId ?? m.defaults.turnsCatalogueId ?? 'isu.turns.2026-27'
  const rel = m.catalogues[id]
  if (!rel) return null
  return (moduleByRelativePath(rel) as TurnsCatalogue) ?? null
}

export function resolvePhysicsTier1(
  catalogueId = 'chorecode.physics.tier1',
): import('../studio/placementPhysics').PhysicsTier1 | null {
  const rel = m.catalogues[catalogueId]
  if (!rel) return null
  return (moduleByRelativePath(rel) as import('../studio/placementPhysics').PhysicsTier1) ?? null
}

export function turnStepOptions(cat: TurnsCatalogue): import('../elementCode').TurnOption[] {
  const mapEntry = (e: TurnStepEntry): import('../elementCode').TurnOption => ({
    code: e.code,
    name: e.name,
    family: e.family,
    difficult: e.difficult,
    notes: e.notes,
  })
  return [...cat.turns.map(mapEntry), ...cat.steps.map(mapEntry)]
}

export function indexCatalogue(cat: ElementsCatalogue) {
  return {
    JUMP: Object.fromEntries(cat.jumps.map((j) => [j.code, j])),
    SPIN: Object.fromEntries(cat.spins.map((s) => [s.code, s])),
    SEQ: Object.fromEntries(cat.sequences.map((s) => [s.code, s])),
  }
}

export function loadElementsCatalogueById(sovTableId: string): ElementsCatalogue | null {
  const rel = m.catalogues[sovTableId]
  if (!rel) return null
  return (moduleByRelativePath(rel) as ElementsCatalogue) ?? null
}

/** Protocol placement codes from a scored-elements catalogue (jumps, spin levels, sequence levels). */
export function enumerateCatalogueElementCodes(cat: ElementsCatalogue): string[] {
  const codes = new Set<string>()
  for (const jump of cat.jumps) codes.add(jump.code)
  for (const spin of cat.spins) {
    for (const level of Object.keys(spin.levels)) codes.add(`${spin.code}${level}`)
  }
  for (const seq of cat.sequences) {
    for (const level of Object.keys(seq.levels)) codes.add(`${seq.code}${level}`)
  }
  return [...codes].sort((a, b) => a.localeCompare(b))
}

export type CatalogueElementCategory = 'jumps' | 'spins' | 'sequences'

export interface CatalogueElementCodeGroup {
  id: CatalogueElementCategory
  label: string
  codes: string[]
}

export function catalogueElementCodeGroups(cat: ElementsCatalogue): CatalogueElementCodeGroup[] {
  const jumps = cat.jumps.map((j) => j.code).sort((a, b) => a.localeCompare(b))
  const spins: string[] = []
  for (const spin of cat.spins) {
    for (const level of Object.keys(spin.levels).sort()) spins.push(`${spin.code}${level}`)
  }
  spins.sort((a, b) => a.localeCompare(b))
  const sequences: string[] = []
  for (const seq of cat.sequences) {
    for (const level of Object.keys(seq.levels).sort()) sequences.push(`${seq.code}${level}`)
  }
  sequences.sort((a, b) => a.localeCompare(b))
  return [
    { id: 'jumps', label: 'Jumps', codes: jumps },
    { id: 'spins', label: 'Spins', codes: spins },
    { id: 'sequences', label: 'Sequences', codes: sequences },
  ]
}

export function defaultCatalogueElementCodeGroups(): CatalogueElementCodeGroup[] {
  const cat = loadElementsCatalogueById(m.defaults.sovTableId)
  return cat ? catalogueElementCodeGroups(cat) : []
}

export function defaultCatalogueElementCodes(): string[] {
  const cat = loadElementsCatalogueById(m.defaults.sovTableId)
  return cat ? enumerateCatalogueElementCodes(cat) : []
}
