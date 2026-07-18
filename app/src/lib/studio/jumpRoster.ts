/** Single-jump roster: explicit storage, implied easier rotations, no combos. */

import type { JumpType } from '../elementCode'
import { parseSingleJump } from '../rosterIntel'
import type { RosterEntry } from '../types-athlete'
import { DEFAULT_SUCCESS_RATE, entrySuccessRate, withSuccessRate } from './rosterSuccess'

export type JumpCellState = 'absent' | 'active' | 'implied'

export interface JumpCellResolution {
  state: JumpCellState
  successRate?: number
  explicit: boolean
}

export function isComboJumpCode(code: string): boolean {
  return code.includes('+')
}

/** Singles only — combinations are derived at planning time, not stored. */
export function explicitSingleJumps(entries: RosterEntry[]): RosterEntry[] {
  return entries.filter((e) => !isComboJumpCode(e.code) && parseSingleJump(e.code) != null)
}

function highestEnabledRotationByType(entries: RosterEntry[]): Map<JumpType, number> {
  const map = new Map<JumpType, number>()
  for (const e of explicitSingleJumps(entries)) {
    const parsed = parseSingleJump(e.code)
    if (!parsed) continue
    const prev = map.get(parsed.type) ?? 0
    if (parsed.rotations > prev) map.set(parsed.type, parsed.rotations)
  }
  return map
}

function isImpliedByHigher(
  entries: RosterEntry[],
  parsed: { rotations: number; type: JumpType },
): boolean {
  const maxRot = highestEnabledRotationByType(entries).get(parsed.type)
  return maxRot != null && parsed.rotations < maxRot
}

/** Enabled singles only — no disabled / in-between state. */
export function sanitizeJumpRoster(entries: RosterEntry[]): RosterEntry[] {
  return explicitSingleJumps(entries).filter((e) => e.enabled !== false)
}

/** UI + gating: explicit entry, or implied from a harder jump of the same type. */
export function resolveJumpCell(entries: RosterEntry[], code: string): JumpCellResolution {
  const parsed = parseSingleJump(code)
  const explicit = sanitizeJumpRoster(entries).find((e) => e.code === code)
  const implied = parsed != null && isImpliedByHigher(sanitizeJumpRoster(entries), parsed)

  if (explicit) {
    return { state: 'active', successRate: entrySuccessRate(explicit), explicit: true }
  }
  if (implied) return { state: 'implied', explicit: false }
  return { state: 'absent', explicit: false }
}

export function isJumpCellKnown(resolution: JumpCellResolution): boolean {
  return resolution.state === 'active' || resolution.state === 'implied'
}

/** Design-tab gating: every rotation up to the hardest stored jump per type. */
export function expandedJumpKeys(entries: RosterEntry[]): Set<string> {
  const keys = new Set<string>()
  for (const e of sanitizeJumpRoster(entries)) {
    const parsed = parseSingleJump(e.code)
    if (!parsed) continue
    for (let r = 1; r <= parsed.rotations; r++) {
      keys.add(`${r}${parsed.type}`)
    }
  }
  return keys
}

function makeJumpKnown(
  entries: RosterEntry[],
  code: string,
  defaultSuccessRate: number,
): RosterEntry[] {
  const list = sanitizeJumpRoster(entries)
  if (list.some((e) => e.code === code)) return list
  return [...list, { code, successRate: defaultSuccessRate, enabled: true }]
}

/** Turn off a known cell; implied cells shed the nearest harder jump of the same type. */
function makeJumpNotKnown(entries: RosterEntry[], code: string): RosterEntry[] {
  const list = sanitizeJumpRoster(entries)
  const parsed = parseSingleJump(code)
  const idx = list.findIndex((e) => e.code === code)
  if (idx >= 0) return list.filter((_, i) => i !== idx)
  if (!parsed) return list

  const harder = list
    .map((e) => ({ e, p: parseSingleJump(e.code) }))
    .filter((x): x is { e: RosterEntry; p: { rotations: number; type: JumpType } } =>
      Boolean(x.p && x.p.type === parsed.type && x.p.rotations > parsed.rotations),
    )
    .sort((a, b) => a.p.rotations - b.p.rotations)

  if (harder.length === 0) return list
  const removeCode = harder[0].e.code
  return list.filter((e) => e.code !== removeCode)
}

/** Click toggle: known ↔ not known (no disabled middle state). */
export function toggleJumpRosterKnown(
  entries: RosterEntry[],
  code: string,
  defaultSuccessRate = DEFAULT_SUCCESS_RATE,
): RosterEntry[] {
  const list = sanitizeJumpRoster(entries)
  const resolution = resolveJumpCell(list, code)
  if (isJumpCellKnown(resolution)) return makeJumpNotKnown(list, code)
  return makeJumpKnown(list, code, defaultSuccessRate)
}

export function nextJumpRosterAfterSuccessRate(
  entries: RosterEntry[],
  code: string,
  successRate: number,
): RosterEntry[] {
  const list = sanitizeJumpRoster(entries)
  const clamped = Math.max(0.05, Math.min(1, successRate))
  const idx = list.findIndex((e) => e.code === code)
  if (idx < 0) {
    return [...list, { code, successRate: clamped, enabled: true }]
  }
  return list.map((e, i) => (i === idx ? withSuccessRate(e, clamped) : e))
}

function activeRosterEntries(entries: RosterEntry[]): RosterEntry[] {
  return entries.filter((e) => e.enabled !== false)
}

export function toggleRosterEntryKnown(
  entries: RosterEntry[],
  code: string,
  defaultSuccessRate = DEFAULT_SUCCESS_RATE,
): RosterEntry[] {
  const list = activeRosterEntries(entries)
  const idx = list.findIndex((e) => e.code === code)
  if (idx >= 0) return list.filter((_, i) => i !== idx)
  return [...list, { code, successRate: defaultSuccessRate, enabled: true }]
}

export function nextRosterAfterSuccessRate(
  entries: RosterEntry[],
  code: string,
  successRate: number,
): RosterEntry[] {
  const list = activeRosterEntries(entries)
  const clamped = Math.max(0.05, Math.min(1, successRate))
  const idx = list.findIndex((e) => e.code === code)
  if (idx < 0) {
    return [...list, { code, successRate: clamped, enabled: true }]
  }
  return list.map((e, i) => (i === idx ? withSuccessRate(e, clamped) : e))
}

export function isRosterCodeKnown(entries: RosterEntry[], code: string): boolean {
  return activeRosterEntries(entries).some((e) => e.code === code)
}
