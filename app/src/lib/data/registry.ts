import manifest from '@data/manifest.json'
import type { ProgramDocument } from '../types'

export interface RequirementsProfile {
  profileId: string
  durationSec: { target: number; toleranceSec: number }
  jumps?: {
    passes?: number
    requiredAxel?: { code: string }
    soloNonAxel?: { min?: number }
    combination?: { count: number }
  }
  spins?: {
    count?: number
    distinctAbbrev?: boolean
    requirements?: {
      id: string
      must?: string
      match?: { op: string; value?: string }
    }[]
  }
  sequences?: {
    stepSequence?: { count?: number }
  }
  notPermitted?: { choreoSequence?: boolean }
}

export interface ElementsCatalogue {
  jumps: { code: string; baseValue: number; revolutions: number }[]
  spins: { code: string; levels: Record<string, number> }[]
  sequences: { code: string; levels: Record<string, number> }[]
}

type Manifest = {
  profiles: Record<string, string>
  catalogues: Record<string, string>
  defaults: { sovTableId: string }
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

function moduleByRelativePath(relative: string): unknown | null {
  const suffix = relative.replace(/^\/+/, '')
  for (const [path, mod] of Object.entries({ ...profileModules, ...catalogueModules })) {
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
  const rel = m.profiles[id]
  if (!rel) return null
  const prof = moduleByRelativePath(rel) as RequirementsProfile | null
  if (!prof || prof.profileId !== id) return null
  return prof
}

export function resolveElementsCatalogue(doc: ProgramDocument): ElementsCatalogue | null {
  const sid = sovTableIdForDocument(doc)
  const rel = m.catalogues[sid]
  if (!rel) return null
  return (moduleByRelativePath(rel) as ElementsCatalogue) ?? null
}

export function indexCatalogue(cat: ElementsCatalogue) {
  return {
    JUMP: Object.fromEntries(cat.jumps.map((j) => [j.code, j])),
    SPIN: Object.fromEntries(cat.spins.map((s) => [s.code, s])),
    SEQ: Object.fromEntries(cat.sequences.map((s) => [s.code, s])),
  }
}
