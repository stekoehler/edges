/**
 * Design-input capture — skater-derived values stored on the program document.
 * Path times, placement warnings, and ice-coverage analytics read from here,
 * not from the coach's local athlete profile (faithful transmission).
 */

import { derived, get } from 'svelte/store'

import { program, updateProgram } from '../document/core'
import { athleteProfile } from '../document/domains/athleteStore'
import type { ProgramDesignInputs, ProgramDocument } from '../types'
import type { AthleteProfile } from '../types-athlete'
import { resolveGlideSpeedMps } from './glideSpeed'
import { DEFAULT_GLIDE_SPEED_MPS } from './pathMetrics'

/** Resolve design glide speed from document snapshot; absent field → legacy default. */
export function resolveDocumentDesignSpeedMps(doc: ProgramDocument | null | undefined): number {
  const mps = doc?.meta?.designInputs?.speedMps
  if (mps != null && Number.isFinite(mps) && mps > 0) return mps
  return DEFAULT_GLIDE_SPEED_MPS
}

/** Reactive design speed for the open program (not athlete profile). */
export const programDesignSpeedMps = derived(program, ($p) => resolveDocumentDesignSpeedMps($p))

export function captureDesignInputsFromAthlete(
  athlete: AthleteProfile | null | undefined,
  speedMps?: number,
): ProgramDesignInputs {
  const resolved = speedMps ?? resolveGlideSpeedMps(athlete ?? null)
  const mps = resolved > 0 ? resolved : DEFAULT_GLIDE_SPEED_MPS
  return {
    speedMps: mps,
    capturedAtUtc: new Date().toISOString(),
    sourceAthleteId: athlete?.athleteId,
  }
}

/** Stamp design inputs on a new or existing program without mutating other meta fields. */
export function withCapturedDesignInputs(
  doc: ProgramDocument,
  athlete: AthleteProfile | null | undefined,
): ProgramDocument {
  return {
    ...doc,
    meta: {
      ...doc.meta,
      designInputs: captureDesignInputsFromAthlete(athlete),
    },
  }
}

/** True when athlete profile speed differs from the program's captured snapshot. */
export function designSpeedDiffersFromAthlete(
  doc: ProgramDocument | null | undefined,
  athlete: AthleteProfile | null | undefined,
): boolean {
  if (!doc) return false
  const docMps = resolveDocumentDesignSpeedMps(doc)
  const athleteMps = resolveGlideSpeedMps(athlete ?? null)
  return Math.abs(docMps - athleteMps) > 0.05
}

/** Explicit coach action — update program snapshot from current athlete profile. */
export function recaptureProgramDesignInputs(): void {
  const doc = get(program)
  if (!doc) return
  const athlete = get(athleteProfile)
  updateProgram((d) => withCapturedDesignInputs(d, athlete))
}
