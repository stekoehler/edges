import type { SpinLevel, SpinType } from '../elementCode'
import { parseSpinCode } from '../rosterIntel'
import { SPIN_LEVELS, SPIN_TYPES, spinCode } from '../studio/rosterGrid'

/** Base spin codes on the type×level grid (no F/C prefix). */
export function baseSpinGridCodes(): string[] {
  return SPIN_TYPES.flatMap((type) => SPIN_LEVELS.map((level) => spinCode(type, level)))
}

export function codesForSpinType(type: SpinType): string[] {
  return SPIN_LEVELS.map((level) => spinCode(type, level))
}

export function codesForSpinLevel(level: SpinLevel): string[] {
  return SPIN_TYPES.map((type) => spinCode(type, level))
}

export function toggleCodeInSet(codes: readonly string[], code: string): string[] {
  const set = new Set(codes)
  if (set.has(code)) set.delete(code)
  else set.add(code)
  return [...set].sort()
}

export function toggleGroupInSet(codes: readonly string[], group: readonly string[]): string[] {
  const set = new Set(codes)
  const allOn = group.every((c) => set.has(c))
  for (const c of group) {
    if (allOn) set.delete(c)
    else set.add(c)
  }
  return [...set].sort()
}

/** True when a scored spin code matches a blocked base grid cell (any F/C variant). */
export function spinMatchesBlockedBase(code: string, blocked: ReadonlySet<string>): boolean {
  const parsed = parseSpinCode(code)
  if (!parsed) return blocked.has(code)
  return blocked.has(`${parsed.type}${parsed.level}`)
}
