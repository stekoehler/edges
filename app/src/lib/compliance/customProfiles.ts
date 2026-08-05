/** Coach custom profile library — templates in coach prefs; copy onto program.ruleset.overlay. */

import { get } from 'svelte/store'

import { randomId } from '../crypto/randomId'
import { updateProgram, program } from '../document/core'
import { loadCoachPrefsDocument, saveCoachPrefsDocument } from '../preferences/coachPrefs'
import { DEFAULT_STUDIO_CONFIG } from '../studio/studioConfig'
import type { ComplianceOverlay } from '../types'

export function listCustomProfileTemplates(): ComplianceOverlay[] {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  return Object.values(doc.overlayTemplates ?? {}).sort((a, b) => a.label.localeCompare(b.label))
}

export function getCustomProfileTemplate(id: string): ComplianceOverlay | null {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  return doc.overlayTemplates?.[id] ?? null
}

export function saveCustomProfileTemplate(overlay: ComplianceOverlay): void {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  const now = new Date().toISOString()
  const existing = doc.overlayTemplates?.[overlay.id]
  const next: ComplianceOverlay = {
    ...overlay,
    updatedUtc: now,
    createdUtc: existing?.createdUtc ?? overlay.createdUtc ?? now,
  }
  doc.overlayTemplates = { ...(doc.overlayTemplates ?? {}), [next.id]: next }
  saveCoachPrefsDocument(doc)
}

export function deleteCustomProfileTemplate(id: string): void {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  if (!doc.overlayTemplates?.[id]) return
  const { [id]: _removed, ...rest } = doc.overlayTemplates
  doc.overlayTemplates = rest
  saveCoachPrefsDocument(doc)
}

export function duplicateCustomProfileTemplate(source: ComplianceOverlay): ComplianceOverlay {
  const copy: ComplianceOverlay = {
    ...structuredClone(source),
    id: newCustomProfileId(),
    label: `${source.label} (copy)`,
    createdUtc: undefined,
    updatedUtc: undefined,
  }
  saveCustomProfileTemplate(copy)
  return copy
}

export function newCustomProfileId(): string {
  return randomId()
}

export function newCustomProfileTemplate(label = 'New custom profile'): ComplianceOverlay {
  const overlay: ComplianceOverlay = {
    id: newCustomProfileId(),
    label,
    schemaVersion: 2,
    rules: [],
  }
  saveCustomProfileTemplate(overlay)
  return overlay
}

export function applyCustomProfileToProgram(template: ComplianceOverlay): void {
  const current = get(program)
  const snapshot: ComplianceOverlay = structuredClone(template)
  snapshot.extendsProfileId = current?.ruleset?.id
  updateProgram((doc) => ({
    ...doc,
    ruleset: { ...doc.ruleset, overlay: snapshot },
  }))
}

export function clearCustomProfileOnProgram(): void {
  updateProgram((doc) => {
    const ruleset = { ...doc.ruleset }
    delete ruleset.overlay
    return { ...doc, ruleset }
  })
}

export function programHasCustomProfile(): boolean {
  return Boolean(get(program)?.ruleset?.overlay)
}

export function customProfileRuleCount(overlay: ComplianceOverlay): number {
  if (overlay.rules?.length) return overlay.rules.length
  return overlay.constraints?.length ?? 0
}
