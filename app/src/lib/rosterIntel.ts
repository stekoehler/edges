/** Roster-aware gating for the Design tab element builder. */

import type { JumpType, SpinBuild, SpinLevel, SpinType } from './elementCode'
import { expandedJumpKeys } from './studio/jumpRoster'
import { enabledCodes, type RosterEntry } from './types-athlete'

const JUMP_TYPES: JumpType[] = ['A', 'T', 'S', 'Lo', 'F', 'Lz', 'Eu']
const SPIN_TYPE_ORDER: SpinType[] = ['CoSp', 'SSp', 'CSp', 'LSp', 'USp']

const SINGLE_JUMP = /^(\d+)(A|T|S|Lo|F|Lz|Eu)/

export interface ParsedSpin {
  flyIn: boolean
  changeFoot: boolean
  type: SpinType
  level: SpinLevel
}

export function parseSingleJump(code: string): { rotations: number; type: JumpType } | null {
  const m = code.trim().match(SINGLE_JUMP)
  if (!m) return null
  return { rotations: Number(m[1]), type: m[2] as JumpType }
}

/** Enabled roster jump keys as `3Lz`, `2A`, … — singles only; easier rotations implied. */
export function rosterJumpKeys(entries: RosterEntry[]): Set<string> {
  return expandedJumpKeys(entries)
}

export function parseSpinCode(code: string): ParsedSpin | null {
  let rest = code.replace(/[V*]+$/g, '')
  let flyIn = false
  let changeFoot = false
  if (rest.startsWith('F')) {
    flyIn = true
    rest = rest.slice(1)
  }
  if (rest.startsWith('C')) {
    changeFoot = true
    rest = rest.slice(1)
  }
  for (const type of SPIN_TYPE_ORDER) {
    if (!rest.startsWith(type)) continue
    const level = rest.slice(type.length) as SpinLevel
    if (['0', 'B', '1', '2', '3', '4'].includes(level)) {
      return { flyIn, changeFoot, type, level }
    }
  }
  return null
}

export function rosterSpins(entries: RosterEntry[]): ParsedSpin[] {
  return enabledCodes(entries)
    .map(parseSpinCode)
    .filter((s): s is ParsedSpin => s != null)
}

function matchesSpin(s: ParsedSpin, partial: SpinBuild): boolean {
  if (partial.flyIn != null && partial.flyIn !== s.flyIn) return false
  if (partial.changeFoot != null && partial.changeFoot !== s.changeFoot) return false
  if (partial.type && partial.type !== s.type) return false
  if (partial.level && partial.level !== s.level) return false
  return true
}

export function hasSpinMatch(spins: ParsedSpin[], partial: SpinBuild): boolean {
  if (spins.length === 0) return true
  return spins.some((s) => matchesSpin(s, partial))
}

export function isJumpInRoster(
  rotations: number,
  type: JumpType,
  keys: Set<string>,
): boolean {
  if (keys.size === 0) return true
  return keys.has(`${rotations}${type}`)
}

export function isJumpTypeKnown(
  type: JumpType,
  rotations: number | undefined,
  keys: Set<string>,
): boolean {
  // Euler is never on the roster grid (it isn't an individually scored jump), so
  // "not in roster" can't mean "unknown" for it — every skater who can do the combo
  // can do the connecting half-loop.
  if (type === 'Eu') return true
  if (keys.size === 0) return true
  if (rotations != null) return isJumpInRoster(rotations, type, keys)
  for (let r = 0; r <= 4; r++) {
    if (isJumpInRoster(r, type, keys)) return true
  }
  return false
}

export function isRotationKnown(
  rotations: number,
  type: JumpType | undefined,
  keys: Set<string>,
): boolean {
  if (type === 'Eu') return true
  if (keys.size === 0) return true
  if (type) return isJumpInRoster(rotations, type, keys)
  return JUMP_TYPES.some((t) => isJumpInRoster(rotations, t, keys))
}

export function isStepCodeKnown(code: string, enabled: string[]): boolean {
  if (enabled.length === 0) return true
  return enabled.includes(code)
}
