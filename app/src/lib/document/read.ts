/**
 * Read-only document projections — pure helpers for Rinkside and tests.
 * No store imports; pass `ProgramDocument | null` from the caller.
 */

import type { Annotation, ProgramChapter, ProgramDocument, ProgramEvent } from '../types'

export function getProgramEvents(doc: ProgramDocument | null): ProgramEvent[] {
  return doc?.events ?? []
}

export function getProgramAnnotations(doc: ProgramDocument | null): Annotation[] {
  return doc?.annotations ?? []
}

export function getProgramChapters(doc: ProgramDocument | null): ProgramChapter[] {
  return doc?.chapters ?? []
}

/** Competition / ruleset context on the program document. */
export function getProgramContext(doc: ProgramDocument | null) {
  return doc?.competition
}

export function getProgramTitle(doc: ProgramDocument | null): string {
  return doc?.meta?.title?.trim() || 'Untitled program'
}
