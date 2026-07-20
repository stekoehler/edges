import type { ProgramEvent } from '../types'
import { expressionLabel } from '../data/expressions'
import { resolveEditDomain } from './designEditGrammar'

/** Events that expose fields in the Design pane Edit tab. */
export function isDesignEditable(event: ProgramEvent | null | undefined): boolean {
  if (!event) return false
  return resolveEditDomain(event) != null
}

export function designEditTitle(event: ProgramEvent): string {
  if (event.expressionId) return expressionLabel(event.expressionId)
  return event.element?.code ?? event.label ?? event.kind
}
