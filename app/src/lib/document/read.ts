/**
 * Read-only document projections — pure helpers for Rinkside and tests.
 *
 * **Mutability:** This module cannot mutate the document (no `updateProgram`, no domain
 * mutators, no `program` writable — R4 CI). Editing is a separate import:
 * `document/mutations.ts`.
 *
 * **Reactivity:** Functions take `ProgramDocument | null` snapshots. For live UI (e.g.
 * Rinkside playback), subscribe to `program` from `document/core.ts` and pass `get(program)`
 * into these helpers inside `$derived` or `.subscribe()`. Reactive wrappers may be added
 * later; the read/mutation split is the intentional seam.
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
