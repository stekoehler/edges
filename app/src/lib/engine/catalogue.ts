import elementsCatalogue from '@data/catalogues/catalogue.elements.2025-26.json'
import profileData from '@data/profiles/profile.junior-ladies-sp.json'

export const catalogue = elementsCatalogue as {
  jumps: { code: string; baseValue: number; revolutions: number }[]
  spins: { code: string; levels: Record<string, number> }[]
  sequences: { code: string; levels: Record<string, number> }[]
}

export const JUMP = Object.fromEntries(catalogue.jumps.map((j) => [j.code, j]))
export const SPIN = Object.fromEntries(catalogue.spins.map((s) => [s.code, s]))
export const SEQ = Object.fromEntries(catalogue.sequences.map((s) => [s.code, s]))

export const juniorLadiesSpProfile = profileData as {
  profileId: string
  durationSec: { target: number; toleranceSec: number }
  jumps: {
    passes: number
    requiredAxel: { code: string }
    combination: { count: number }
  }
  spins: { count: number }
  notPermitted?: { choreoSequence?: boolean }
}
