/** DEU-S-style roster grid constants and helpers. */

import type { JumpType, SpinLevel, SpinType, StepLevel, StepSeqType } from '../elementCode'
export { STEP_SEQ_TYPES } from '../elementCode'
import type { RosterEntry } from '../types-athlete'
import { sanitizeJumpRoster } from './jumpRoster'

export const JUMP_COLUMNS: { type: JumpType; label: string }[] = [
  { type: 'T', label: 'T' },
  { type: 'S', label: 'S' },
  { type: 'Lo', label: 'Lo' },
  { type: 'F', label: 'F' },
  { type: 'Lz', label: 'Lz' },
  { type: 'A', label: 'A' },
]

export const JUMP_ROTATIONS = [1, 2, 3, 4] as const

export const SPIN_TYPES: SpinType[] = ['USp', 'LSp', 'CSp', 'SSp', 'CoSp']
export const SPIN_LEVELS: SpinLevel[] = ['0', 'B', '1', '2', '3', '4']

export const STEP_LEVELS: StepLevel[] = ['1', '2', '3', '4']

export const DEFAULT_SUCCESS_RATE = 0.75
/** @deprecated */ export const DEFAULT_LAND_RATE = DEFAULT_SUCCESS_RATE

export type RosterCellState = 'absent' | 'active'

export function jumpCode(rot: number, type: JumpType): string {
  return `${rot}${type}`
}

export function spinCode(type: SpinType, level: SpinLevel): string {
  return `${type}${level}`
}

export function stepCode(seqType: StepSeqType, level: StepLevel): string {
  return `${seqType}${level}`
}

export function rosterCellState(entries: RosterEntry[], code: string): RosterCellState {
  const entry = entries.find((e) => e.code === code)
  if (!entry || entry.enabled === false) return 'absent'
  return 'active'
}

export function isComboCode(code: string): boolean {
  return code.includes('+')
}

/** @deprecated Combos are not stored in jump roster. */
export function comboEntries(entries: RosterEntry[]): RosterEntry[] {
  return entries.filter((e) => isComboCode(e.code))
}

export function singlesEntries(entries: RosterEntry[]): RosterEntry[] {
  return sanitizeJumpRoster(entries)
}

export function formatSuccessRate(rate: number | undefined): string {
  if (rate == null) return ''
  return `${Math.round(rate * 100)}%`
}

/** @deprecated */ export const formatLandRate = formatSuccessRate

const BASE_SPIN_CODES = new Set(
  SPIN_TYPES.flatMap((type) => SPIN_LEVELS.map((level) => spinCode(type, level))),
)

/** Spins with F/C modifiers or other codes outside the base type×level grid. */
export function otherSpinEntries(entries: RosterEntry[]): RosterEntry[] {
  return entries.filter((e) => !BASE_SPIN_CODES.has(e.code))
}
