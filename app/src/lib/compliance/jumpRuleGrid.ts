import type { JumpType } from '../elementCode'
import { JUMP_COLUMNS, JUMP_ROTATIONS, jumpCode } from '../studio/rosterGrid'

/** Scored solo jumps on the 4×6 roster grid (Euler excluded — not a scored jump). */
export function scoredJumpGridCodes(): string[] {
  return JUMP_ROTATIONS.flatMap((rot) => JUMP_COLUMNS.map((col) => jumpCode(rot, col.type)))
}

export function codesForRotation(rot: number): string[] {
  return JUMP_COLUMNS.map((col) => jumpCode(rot, col.type))
}

export function codesForJumpType(type: JumpType): string[] {
  return JUMP_ROTATIONS.map((rot) => jumpCode(rot, type))
}

export function toggleCodeInSet(codes: readonly string[], code: string): string[] {
  const set = new Set(codes)
  if (set.has(code)) set.delete(code)
  else set.add(code)
  return [...set].sort()
}

/** Toggle entire row or column — all on → all off; otherwise all on. */
export function toggleGroupInSet(codes: readonly string[], group: readonly string[]): string[] {
  const set = new Set(codes)
  const allOn = group.every((c) => set.has(c))
  for (const c of group) {
    if (allOn) set.delete(c)
    else set.add(c)
  }
  return [...set].sort()
}
