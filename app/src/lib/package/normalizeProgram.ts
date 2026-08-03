/**
 * Load-time program normalization — migration, documentId stamp, newer-format warnings (WP-02).
 */

import {
  applyProgramContextPatch,
  legacyCompetitionDefaultsPatch,
  syncDocumentRuleset,
} from '../studio/rulesetResolver'
import type { ProgramDocument } from '../types'
import {
  compareFormatVersions,
  CURRENT_PROGRAM_FORMAT_VERSION,
  MAX_READ_PROGRAM_FORMAT_VERSION,
} from './formatVersion'

export interface NormalizeProgramResult {
  program: ProgramDocument
  warnings: string[]
  /** True when formatVersion was upgraded on load. */
  migrated: boolean
}

function newDocumentId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `doc-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function ensureDocumentId(doc: ProgramDocument): ProgramDocument {
  if (doc.documentId?.trim()) return doc
  return { ...doc, documentId: newDocumentId() }
}

function ensureCompetitionDefaults(doc: ProgramDocument): ProgramDocument {
  return applyProgramContextPatch(doc, legacyCompetitionDefaultsPatch(doc))
}

function migrateProgramVersion(doc: ProgramDocument): { program: ProgramDocument; migrated: boolean } {
  let current = structuredClone(doc)
  let version = current.formatVersion?.trim() || '0.2'
  let migrated = false

  if (compareFormatVersions(version, '0.2') < 0) {
    version = '0.2'
  }

  while (compareFormatVersions(version, CURRENT_PROGRAM_FORMAT_VERSION) < 0) {
    if (version === '0.2') {
      current = ensureCompetitionDefaults(current)
      version = '0.3'
    } else if (version === '0.3') {
      version = '0.4'
    } else {
      break
    }
    current = { ...current, formatVersion: version }
    migrated = true
  }

  return { program: syncDocumentRuleset(current), migrated }
}

/** Normalize a loaded program — migrate older versions, stamp id, warn on newer-than-app. */
export function normalizeLoadedProgram(raw: ProgramDocument): NormalizeProgramResult {
  const warnings: string[] = []
  const version = raw.formatVersion?.trim() || '0.2'

  if (compareFormatVersions(version, MAX_READ_PROGRAM_FORMAT_VERSION) > 0) {
    warnings.push(
      `This file was saved with a newer EDGES version (format ${version}). Some details may not appear.`,
    )
    return {
      program: ensureDocumentId(structuredClone(raw)),
      warnings,
      migrated: false,
    }
  }

  const { program: migratedProgram, migrated } = migrateProgramVersion(raw)
  return {
    program: ensureDocumentId(migratedProgram),
    warnings,
    migrated,
  }
}
