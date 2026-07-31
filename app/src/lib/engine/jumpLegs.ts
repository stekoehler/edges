/** Shared jump leg parsing — combos, sequences, Euler handling. */

import { parseSingleJump } from '../rosterIntel'
import type { ProgramEvent } from '../types'

export interface ParsedJumpLeg {
  rotations: number
  type: string
  raw: string
}

export function parseComboLegs(code: string): ParsedJumpLeg[] {
  const normalized = code.replace(/\+SEQ$/i, '')
  return normalized
    .split('+')
    .map((leg) => leg.trim())
    .filter(Boolean)
    .map((raw) => {
      const parsed = parseSingleJump(raw)
      if (!parsed) return { rotations: 0, type: '', raw }
      return { rotations: parsed.rotations, type: parsed.type, raw }
    })
}

export function isSequenceCode(code: string): boolean {
  return /\+SEQ$/i.test(code.trim())
}

export function isSequenceElement(type: string | undefined, code: string): boolean {
  return type === 'jump_sequence' || isSequenceCode(code)
}

export function isComboElement(type: string | undefined, code: string): boolean {
  if (type === 'jump') return false
  if (isSequenceElement(type, code)) return false
  return type === 'jump_combo' || code.includes('+')
}

/** Listed legs; Euler optionally excluded from count (Comm 2770). */
export function listedLegs(code: string, excludeEuler = true): ParsedJumpLeg[] {
  return parseComboLegs(code).filter((leg) => leg.type && (!excludeEuler || leg.type !== 'Eu'))
}

export function eulerLegCount(code: string): number {
  return parseComboLegs(code).filter((leg) => leg.type === 'Eu').length
}

export function multiJumpPasses(events: ProgramEvent[]): ProgramEvent[] {
  return events.filter(
    (e) =>
      e.kind === 'element' &&
      e.element &&
      ['jump_combo', 'jump_sequence'].includes(e.element.type ?? '') &&
      e.element.code.includes('+'),
  )
}
