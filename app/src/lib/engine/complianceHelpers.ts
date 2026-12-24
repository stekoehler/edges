/** Shared compliance counting/matching — base profile + custom profile evaluators. */

import type { ProgramDocument, ProgramEvent } from '../types'

export function stripSigns(code: string): string {
  return ['<<', '<', 'e', '!', 'q'].reduce((c, s) => c.replaceAll(s, ''), code)
}

export function isAxel(code: string): boolean {
  return stripSigns(code).endsWith('A')
}

/** Spin name without its level or the panel's `V` / `*` marks: `CCoSp3V` → `CCoSp`. */
export function spinAbbrev(code: string): string {
  return code.replace(/[0B1234]?[V*]*$/, '')
}

/** Basic position a spin ends in — a flying spin is named for its landing position. */
export function spinPosition(code: string): string | null {
  return /^F?C?([CSLU])Sp$/.exec(spinAbbrev(code))?.[1] ?? null
}

export function matchSpinCodes(
  codes: string[],
  matcher: { op: string; value?: string; values?: string[] },
): boolean {
  const value = matcher.value ?? ''
  if (matcher.op === 'abbrev_in') return codes.some((c) => matcher.values?.includes(spinAbbrev(c)))
  if (matcher.op === 'prefix') return codes.some((c) => c.startsWith(value))
  if (matcher.op === 'contains') return codes.some((c) => c.includes(value))
  if (matcher.op === 'abbrev_not_prefix') return codes.some((c) => !spinAbbrev(c).startsWith(value))
  return false
}

export function scoredElements(doc: ProgramDocument): ProgramEvent[] {
  return doc.events.filter((e) => e.kind === 'element' && e.element)
}

export function jumpPassElements(doc: ProgramDocument): ProgramEvent[] {
  return scoredElements(doc).filter((e) =>
    ['jump', 'jump_combo', 'jump_sequence'].includes(e.element!.type ?? ''),
  )
}

export function soloJumpCodes(doc: ProgramDocument): string[] {
  return scoredElements(doc)
    .filter((e) => e.element?.type === 'jump')
    .map((e) => e.element!.code)
}

export function spinCodes(doc: ProgramDocument): string[] {
  return scoredElements(doc)
    .filter((e) => e.element?.type === 'spin')
    .map((e) => e.element!.code)
}

export function elementsOfTypes(doc: ProgramDocument, types: Set<string>): ProgramEvent[] {
  return scoredElements(doc).filter((e) => e.element?.type && types.has(e.element.type))
}
