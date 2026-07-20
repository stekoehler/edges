import { elementValue } from '../engine/score'
import type { ProgramDocument } from '../types'

/** Catalogue-first BV for edit display — never coach-typed in the Design pane. */
export function derivedBaseValue(
  code: string,
  doc: ProgramDocument,
  planned?: number | null,
): number | null {
  const fromCatalogue = elementValue(code, doc)
  if (fromCatalogue != null && Number.isFinite(fromCatalogue)) return fromCatalogue
  if (planned != null && Number.isFinite(planned)) return planned
  return null
}
