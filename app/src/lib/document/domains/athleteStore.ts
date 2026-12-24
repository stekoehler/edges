/**
 * Local athlete profile + roster — not persisted in `.edges`.
 *
 * A profile belongs to a specific program via `program.meta.athleteId`, not to the session:
 * each athlete's data lives in its own dictionary entry (athletePrefs.ts), and opening a
 * different program swaps in that program's own linked profile (see the `program.subscribe`
 * below). Never assume the currently active profile "belongs" to whatever program is open —
 * that assumption is exactly the bug this replaced (see progress.md, 2026-08-03: a fictional
 * sample athlete silently overwrote a real one because both shared one global slot).
 */

import { get, derived, writable } from 'svelte/store'

import { randomId } from '../../crypto/randomId'
import { grantConsent } from '../../governance/consent'
import { personalizationAllowed } from '../../governance/featureGate'
import {
  loadAthleteProfileById,
  migrateLegacySingleAthleteProfile,
  saveAthleteProfileById,
} from '../../preferences/athletePrefs'
import { resolveComplianceCategory } from '../../studio/ageGroupResolver'
import { resolveGlideSpeedMps } from '../../studio/glideSpeed'
import {
  nextJumpRosterAfterSuccessRate,
  nextRosterAfterSuccessRate,
  toggleJumpRosterKnown,
  toggleRosterEntryKnown,
} from '../../studio/jumpRoster'
import { resolveDefaultSuccessRate } from '../../studio/rosterSuccess'
import { mergeScoresheetIntoRoster, type RosterMergeResult } from '../../import/scoresheetRosterMerge'
import { scoresheetFingerprint, type ParsedScoresheet } from '../../import/scoresheetParser'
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
import type { ProgramDocument, ProgramSegment } from '../../types'
import { program, registerPackageLoadEffect, updateProgram } from '../core'

migrateLegacySingleAthleteProfile()

export const athleteProfile = writable<AthleteProfile | null>(null)

/** Swap the active profile to whatever the given program is actually linked to (by id) — never
 *  carries over whatever profile a *different* program left active. */
function switchToProgramAthlete(doc: ProgramDocument | null): void {
  const stored = loadAthleteProfileById(doc?.meta?.athleteId)
  athleteProfile.set(stored ? normalizeAthleteProfile(stored) : null)
}

let lastSyncedDocumentId: string | null | undefined
program.subscribe((doc) => {
  const docId = doc?.documentId ?? null
  if (docId === lastSyncedDocumentId) return
  lastSyncedDocumentId = docId
  switchToProgramAthlete(doc)
})

/** Link the currently open program to this athlete id (coach explicitly attached it). No-op
 *  without an open program or an id — never silently relinks an already-linked program. */
function linkCurrentProgramToAthlete(athleteId: string | undefined): void {
  if (!athleteId) return
  const doc = get(program)
  if (!doc || doc.meta?.athleteId === athleteId) return
  updateProgram(
    (d) => ({ ...d, meta: { ...d.meta, athleteId } }),
    { recordHistory: false },
  )
}

export const glideSpeedMps = derived(athleteProfile, ($p) => resolveGlideSpeedMps($p))

export interface PendingCategorySync {
  documentId: string | undefined
  category: string
  segment: ProgramSegment
  resolvedId: string | undefined
  previousRulesetId: string
  athleteLabel: string
}

/** Set when applying the athlete's derived category/ruleset would overwrite an already-resolved
 * compliance profile — surfaced as a confirm dialog (App.svelte) rather than applied silently.
 * Scoped to `documentId`: if the coach switches programs before confirming, the sync must not
 * silently land on whatever document happens to be open when they click through. */
export const pendingCategorySync = writable<PendingCategorySync | null>(null)

registerPackageLoadEffect(() => pendingCategorySync.set(null))

function applyCategorySync(category: string, segment: ProgramSegment) {
  updateProgram((d) =>
    syncDocumentRuleset(
      applyProgramContextPatch(d, { category, segment, syncDuration: false }),
    ),
  )
}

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

  // Already had a resolved profile and this would change it — ask first, don't clobber.
  if (doc.ruleset?.id && doc.ruleset.id !== resolvedId) {
    pendingCategorySync.set({
      documentId: doc.documentId,
      category,
      segment,
      resolvedId,
      previousRulesetId: doc.ruleset.id,
      athleteLabel: athlete?.label ?? 'this athlete',
    })
    return
  }

  applyCategorySync(category, segment)
}

export function confirmPendingCategorySync() {
  const pending = get(pendingCategorySync)
  pendingCategorySync.set(null)
  if (!pending) return
  // The coach may have switched programs while the confirm dialog was open — never apply a
  // sync derived from a different document to whatever happens to be open now.
  if (get(program)?.documentId !== pending.documentId) return
  applyCategorySync(pending.category, pending.segment)
}

export function cancelPendingCategorySync() {
  pendingCategorySync.set(null)
}

/**
 * Sets the active in-memory profile and persists it under its own athleteId — does NOT link it
 * to whatever program is currently open (that's a separate, explicit action; see
 * importAthleteProfile). Safe to call from roster/planning edits on an already-linked profile.
 */
export function setAthleteProfile(profile: AthleteProfile) {
  const next = normalizeAthleteProfile(profile)
  athleteProfile.set(next)
  saveAthleteProfileById(next)
  syncProgramCategoryFromAthlete()
}

function persistAthleteProfile(next: AthleteProfile) {
  saveAthleteProfileById(next)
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

/**
 * Merge parsed scoresheets into the roster — same consent gate as manual success-rate edits.
 * Returns null (and does nothing) when personalization isn't granted; otherwise returns the
 * merge result (warnings, which codes updated, which were skipped for having `manualOverride`)
 * so the review UI can report back to the coach.
 */
export function applyScoresheetImport(sheets: ParsedScoresheet[]): RosterMergeResult | null {
  const p = get(athleteProfile)
  if (!p || !personalizationAllowed('ROSTER_SUCCESS_RATES', p)) return null
  const result = mergeScoresheetIntoRoster(p.roster, sheets, new Date().toISOString())
  athleteProfile.update((current) => {
    if (!current) return current
    const importedScoresheets = [
      ...new Set([
        ...(current.provenance?.importedScoresheets ?? []),
        ...sheets.map(scoresheetFingerprint),
      ]),
    ]
    return persistAthleteProfile({
      ...current,
      roster: result.roster,
      provenance: { ...current.provenance, importedScoresheets },
    })
  })
  return result
}

/** Explicit coach action — attach a profile to whatever program is currently open. */
export function importAthleteProfile(raw: AthleteProfile, opts?: { attestConsent?: boolean }) {
  let profile = normalizeImportedAthleteProfile(raw)
  if (opts?.attestConsent) {
    profile = grantConsent(profile)
  }
  setAthleteProfile(profile)
  linkCurrentProgramToAthlete(profile.athleteId)
  return profile
}

function freshAthleteId(): string {
  return randomId()
}

/** "Load demo roster" — only reached when the open program has no linked athlete yet
 *  (switchToProgramAthlete already left `athleteProfile` null in that case). Gets a fresh
 *  athleteId, not the shipped template's own id — two different real athletes both starting
 *  from the demo roster must not end up sharing one dictionary entry. */
export async function ensureAthleteProfile() {
  const current = get(athleteProfile)
  if (current) {
    syncProgramCategoryFromAthlete()
    return current
  }
  // Nothing to attach a freshly-fetched profile to — called on app boot before any program is
  // open; skip rather than create an orphaned dictionary entry that no program ever links to.
  if (!get(program)) return null
  try {
    const res = await fetch('/demo/athlete.example.json')
    if (res.ok) {
      const data = (await res.json()) as AthleteProfile
      const profile = normalizeAthleteProfile({ ...data, athleteId: freshAthleteId() })
      setAthleteProfile(profile)
      linkCurrentProgramToAthlete(profile.athleteId)
      return profile
    }
  } catch {
    /* optional */
  }
  return null
}

/**
 * A `.edges` file's own embedded athlete is trusted data, not an external import — its
 * consent status is canonical. `importAthleteProfile` is for genuinely external sources
 * (standalone athlete-file import, settings import) where the coach must re-attest.
 */
registerPackageLoadEffect((pkg) => {
  if (pkg.athleteProfile) {
    setAthleteProfile(normalizeAthleteProfile(pkg.athleteProfile))
  }
})
