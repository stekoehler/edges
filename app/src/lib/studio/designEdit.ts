import type { ProgramEvent } from '../types'
import { resolveEditDomain } from './designEditGrammar'

/** Events that expose fields in the Design pane Edit tab. */
export function isDesignEditable(event: ProgramEvent | null | undefined): boolean {
  if (!event) return false
  return resolveEditDomain(event) != null
}

export function designEditTitle(event: ProgramEvent): string {
  return event.element?.code ?? event.label ?? event.expressionId ?? event.kind
}
