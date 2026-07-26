/**
 * Package manifest construction — denormalized mirrors from program.json (WP-02).
 * program.json remains authoritative; manifest fields are pack-time snapshots for vault listing.
 */

import { readProgramContext } from '../studio/rulesetResolver'
import type { PackageManifest, ProgramDocument } from '../types'
import type { AthleteProfile } from '../types-athlete'
import { APP_VERSION, PACKAGE_VERSION } from './formatVersion'
import { buildLibraryStamp } from './libraryStamp'
import { getLocalAuthorMarker } from './localAuthor'

export const PROGRAM_FILENAME = 'program.json'

export interface BuildManifestOptions {
  exportedBy?: string
  assets?: PackageManifest['assets']
  createdUtc?: string
  /** Preserve from prior manifest on re-export; defaults to local install marker. */
  createdBy?: string
  lastModifiedBy?: string
  athlete?: PackageManifest['athlete']
  /** Used for library stamp PCS baseline when athlete is not embedded. */
  athleteProfile?: AthleteProfile | null
}

function inferRulesetMeta(program: ProgramDocument) {
  const ruleset = program.ruleset ?? {}
  const catalogues: Record<string, string> = {
    elements: 'catalogue.elements.2026-27.json',
    turns: 'catalogue.turns-steps.2026-27.json',
  }
  if (program.discipline === 'pairs') catalogues.pairs = 'catalogue.pairs.2026-27.json'
  return {
    id: ruleset.id,
    profileId: ruleset.id,
    sovTableId: ruleset.sovTableId,
    catalogues,
  }
}

/** Cheap-to-read program summary for manifest.program (mirrors program.json fields). */
export function manifestProgramSummary(program: ProgramDocument) {
  const meta = program.meta ?? {}
  const ctx = readProgramContext(program)
  return {
    filename: PROGRAM_FILENAME,
    formatVersion: program.formatVersion,
    title: meta.title,
    documentId: program.documentId,
    skater: meta.skater,
    season: program.competition?.season ?? ctx.season,
    athleteId: meta.athleteId,
  }
}

export function buildManifestFromProgram(
  program: ProgramDocument,
  options?: BuildManifestOptions,
): PackageManifest {
  const author = getLocalAuthorMarker()
  return {
    packageVersion: PACKAGE_VERSION,
    format: 'edges',
    createdUtc:
      options?.createdUtc ?? new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    exportedBy: options?.exportedBy,
    createdBy: options?.createdBy ?? author,
    lastModifiedBy: options?.lastModifiedBy ?? author,
    writerAppVersion: APP_VERSION,
    program: manifestProgramSummary(program),
    ruleset: inferRulesetMeta(program),
    assets: options?.assets ?? [],
    athlete: options?.athlete,
    library: buildLibraryStamp(program, options?.athleteProfile),
  }
}
