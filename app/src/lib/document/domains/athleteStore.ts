/** Local athlete profile + roster — not persisted in `.edges`. */

import { get, derived, writable } from 'svelte/store'

import { grantConsent } from '../../governance/consent'
import { personalizationAllowed } from '../../governance/featureGate'
import { ATHLETE_PROFILE_STORAGE_KEY } from '../../preferences/athletePrefs'
import { resolveComplianceCategory } from '../../studio/ageGroupResolver'
import { resolveGlideSpeedMps } from '../../studio/glideSpeed'
import {
  nextJumpRosterAfterSuccessRate,
  nextRosterAfterSuccessRate,
  toggleJumpRosterKnown,
  toggleRosterEntryKnown,
} from '../../studio/jumpRoster'
import { resolveDefaultSuccessRate } from '../../studio/rosterSuccess'
import {
  applyProgramContextPatch,
  deriveRulesetProfile,
  normalizeProgramSegment,
  readProgramContext,
  rulesetModeForDocument,
  suggestedSegmentForCategory,
  syncDocumentRuleset,
} from '../../studio/rulesetResolver'
import { normalizeAthleteProfile, normalizeImportedAthleteProfile, type AthleteProfile } from '../../types-athlete'
import { program, registerPackageLoadEffect, updateProgram } from '../core'

const ATHLETE_STORAGE_KEY = ATHLETE_PROFILE_STORAGE_KEY

export const athleteProfile = writable<AthleteProfile | null>(null)

export const glideSpeedMps = derived(athleteProfile, ($p) => resolveGlideSpeedMps($p))

/** Re-derive competition category + ruleset when skater level axes change (auto mode only). */
export function syncProgramCategoryFromAthlete() {
  const athlete = get(athleteProfile)
  const doc = get(program)
  if (!doc || rulesetModeForDocument(doc) !== 'auto') return

  const category = resolveComplianceCategory(athlete)
  if (!category) return

  const segment = suggestedSegmentForCategory(
    category,
    normalizeProgramSegment(doc.segment),
  )
  const resolvedId = deriveRulesetProfile({
    ...readProgramContext(doc),
    category,
    segment,
  })?.id

  if (
    doc.competition?.category === category &&
    normalizeProgramSegment(doc.segment) === segment &&
    doc.ruleset?.id &&
    doc.ruleset.id === resolvedId
  ) {
    return
  }

  updateProgram((d) =>
    syncDocumentRuleset(
      applyProgramContextPatch(d, { category, segment, syncDuration: false }),
    ),
  )
}

export function setAthleteProfile(profile: AthleteProfile) {
  const current = get(athleteProfile)
  let next = normalizeAthleteProfile(profile)
  if (!personalizationAllowed('ATHLETE_IDENTITY', next)) {
    next = {
      ...next,
      label: current?.label ?? 'Unnamed athlete',
      age: current?.age,
      ageGroup: current?.ageGroup,
      club: current?.club,
      federation: current?.federation,
      discipline: current?.discipline ?? next.discipline,
    }
  }
  athleteProfile.set(next)
  try {
    localStorage.setItem(ATHLETE_STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
  syncProgramCategoryFromAthlete()
}

export function loadAthleteProfile(): AthleteProfile | null {
  try {
    const raw = localStorage.getItem(ATHLETE_STORAGE_KEY)
    if (raw) return JSON.parse(raw) as AthleteProfile
  } catch {
    /* ignore */
  }
  return null
}

function persistAthleteProfile(next: AthleteProfile) {
  try {
    localStorage.setItem(ATHLETE_STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
  return next
}

export function toggleRosterCode(category: 'jumps' | 'spins' | 'steps', code: string) {
  athleteProfile.update((p) => {
    if (!p) return p
    const roster = { ...p.roster }
    roster[category] = roster[category].map((e) =>
      e.code === code ? { ...e, enabled: e.enabled === false } : e,
    )
    return persistAthleteProfile({ ...p, roster })
  })
}

export function toggleRosterKnown(
  category: 'jumps' | 'spins' | 'steps',
  code: string,
  defaultSuccessRate?: number,
) {
  athleteProfile.update((p) => {
    if (!p || !personalizationAllowed('ROSTER_REPERTOIRE', p)) return p
    const fallback = defaultSuccessRate ?? resolveDefaultSuccessRate(p.planning)
    const nextList =
      category === 'jumps'
        ? toggleJumpRosterKnown(p.roster.jumps, code, fallback)
        : toggleRosterEntryKnown(p.roster[category], code, fallback)
    return persistAthleteProfile({ ...p, roster: { ...p.roster, [category]: nextList } })
  })
}

/** @deprecated Use toggleRosterKnown */
export function addRosterEntry(
  category: 'jumps' | 'spins' | 'steps',
  code: string,
  defaultSuccessRate?: number,
) {
  toggleRosterKnown(category, code, defaultSuccessRate)
}

/** @deprecated */
export function disableRosterEntry(category: 'jumps' | 'spins' | 'steps', code: string) {
  removeRosterEntry(category, code)
}

export function removeRosterEntry(category: 'jumps' | 'spins' | 'steps', code: string) {
  athleteProfile.update((p) => {
    if (!p) return p
    const nextList = p.roster[category].filter((e) => e.code !== code)
    return persistAthleteProfile({ ...p, roster: { ...p.roster, [category]: nextList } })
  })
}

/** @deprecated */
export function cycleRosterEntry(
  category: 'jumps' | 'spins' | 'steps',
  code: string,
  defaultSuccessRate = 0.75,
) {
  toggleRosterKnown(category, code, defaultSuccessRate)
}

export function setRosterSuccessRate(
  category: 'jumps' | 'spins' | 'steps',
  code: string,
  successRate: number,
) {
  athleteProfile.update((p) => {
    if (!p || !personalizationAllowed('ROSTER_SUCCESS_RATES', p)) return p
    const clamped = Math.max(0.05, Math.min(1, successRate))
    const nextList =
      category === 'jumps'
        ? nextJumpRosterAfterSuccessRate(p.roster.jumps, code, clamped)
        : nextRosterAfterSuccessRate(p.roster[category], code, clamped)
    return persistAthleteProfile({ ...p, roster: { ...p.roster, [category]: nextList } })
  })
}

/** @deprecated Use setRosterSuccessRate */
export const setRosterLandRate = setRosterSuccessRate

export function importAthleteProfile(raw: AthleteProfile, opts?: { attestConsent?: boolean }) {
  let profile = normalizeImportedAthleteProfile(raw)
  if (opts?.attestConsent) {
    profile = grantConsent(profile)
  }
  setAthleteProfile(profile)
  return profile
}

export async function ensureAthleteProfile() {
  const current = get(athleteProfile)
  if (current) {
    syncProgramCategoryFromAthlete()
    return current
  }

  const cached = loadAthleteProfile()
  if (cached) {
    const profile = normalizeAthleteProfile(cached)
    athleteProfile.set(profile)
    syncProgramCategoryFromAthlete()
    return profile
  }
  try {
    const res = await fetch('/demo/athlete.example.json')
    if (res.ok) {
      const data = (await res.json()) as AthleteProfile
      const profile = normalizeAthleteProfile(data)
      setAthleteProfile(profile)
      return profile
    }
  } catch {
    /* optional */
  }
  return null
}

registerPackageLoadEffect((pkg) => {
  if (pkg.athleteProfile) {
    importAthleteProfile(pkg.athleteProfile)
  }
})
