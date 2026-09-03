/**
 * Tier-1 physics → real-time placement hints. Data: metadata.physics.tier1.json
 * See docs/PHYSICS_METADATA.md
 */

import type { JumpSegment, JumpType } from '../elementCode'
import { buildJumpFromSegments } from '../elementCode'
import { parseSingleJump } from '../rosterIntel'
import type { PlacementPayload } from './placement'
import type { ProgramEvent } from '../types'
import physicsJson from '@data/catalogues/metadata.physics.tier1.json'

export type FootCode = 'L' | 'R'
export type EdgeCode = 'FI' | 'FO' | 'BI' | 'BO'

export interface FootEdge {
  foot: FootCode
  edge: EdgeCode
}

export interface PhysicsJump {
  abbr: string
  takeoffFoot: FootCode
  takeoffEdge: EdgeCode
  toeAssist?: boolean
  approach?: string
}

export interface PhysicsTier1 {
  jumps: Record<string, PhysicsJump>
  universalLanding: FootEdge
  combinationRule: { rule: string; consequence: string; example: string }
}

export type PhysicsHintSeverity = 'info' | 'warn' | 'block'

export interface PlacementPhysicsHint {
  severity: PhysicsHintSeverity
  message: string
}

const physics = physicsJson as PhysicsTier1

const JUMP_TYPE_TO_NAME: Record<JumpType, string> = {
  A: 'Axel',
  T: 'Toe Loop',
  S: 'Salchow',
  Lo: 'Loop',
  F: 'Flip',
  Lz: 'Lutz',
  Eu: 'Euler',
}

const VALID_EDGES = new Set<EdgeCode>(['FI', 'FO', 'BI', 'BO'])

/**
 * Euler takes off from the universal jump-landing edge (RBO) — that's what lets it
 * connect any jump to a Salchow/Flip continuation — and lands on LBI, opposite foot.
 * Not in metadata.physics.tier1.json's `jumps` table (it's a connector, not a scored
 * jump), so both ends are hardcoded here rather than looked up.
 */
const EULER_LANDING: FootEdge = { foot: 'L', edge: 'BI' }

export function formatFootEdge(fe: FootEdge): string {
  return `${fe.foot}${fe.edge}`
}

function normalizeFootEdge(foot?: string, edge?: string): FootEdge | null {
  if (!foot || !edge) return null
  const f = foot.toUpperCase()
  const e = edge.toUpperCase()
  if (f !== 'L' && f !== 'R') return null
  if (!VALID_EDGES.has(e as EdgeCode)) return null
  return { foot: f as FootCode, edge: e as EdgeCode }
}

export function footEdgesMatch(a: FootEdge, b: FootEdge): boolean {
  return a.foot === b.foot && a.edge === b.edge
}

export function takeoffForJumpType(type: JumpType): FootEdge | null {
  if (type === 'Eu') {
    // Euler's takeoff is the universal jump landing (RBO) — it directly follows
    // whatever jump preceded it, same as any other connecting leg.
    return { foot: physics.universalLanding.foot, edge: physics.universalLanding.edge }
  }
  const name = JUMP_TYPE_TO_NAME[type]
  const jump = name ? physics.jumps[name] : undefined
  if (!jump) return null
  return { foot: jump.takeoffFoot, edge: jump.takeoffEdge }
}

/** Exit foot/edge after an element — explicit state or jump landing default. */
export function inferExitFootEdge(event: ProgramEvent): FootEdge | null {
  const explicit = normalizeFootEdge(event.exit?.foot, event.exit?.edge)
  if (explicit) return explicit

  const code = event.element?.code
  if (!code) return null
  const head = parseSingleJump(code.split('+')[0]?.trim() ?? '')
  if (!head && !event.element?.type?.includes('jump')) return null
  if (head || event.element?.type?.includes('jump')) {
    return { ...physics.universalLanding }
  }
  return null
}

function jumpApproachNote(type: JumpType): string | undefined {
  const name = JUMP_TYPE_TO_NAME[type]
  return name ? physics.jumps[name]?.approach : undefined
}

function comboSegmentLabel(type: JumpType, rotations: number): string {
  return `${rotations}${type}`
}

function parseJumpLegs(code: string): { rotations: number; type: JumpType }[] {
  return code
    .split('+')
    .map((s) => parseSingleJump(s.trim()))
    .filter((p): p is { rotations: number; type: JumpType } => p != null)
}

/** Second+ jump legs must take off from the universal RBO landing of the prior leg. */
export function validateComboInternalLegs(code: string): PlacementPhysicsHint | null {
  const legs = parseJumpLegs(code)
  if (legs.length < 2) return null

  let landing = { ...physics.universalLanding }

  for (let i = 1; i < legs.length; i++) {
    if (legs[i].type === 'Eu') {
      // An Euler connects the universal RBO jump-landing to an LBI takeoff (that's its whole
      // purpose — enabling a Salchow/Flip to follow) — carry that forward as the new landing,
      // not the RBO landing it started from.
      landing = EULER_LANDING
      continue
    }
    const takeoff = takeoffForJumpType(legs[i].type)
    if (!takeoff) continue
    if (!footEdgesMatch(landing, takeoff)) {
      const prev = comboSegmentLabel(legs[i - 1].type, legs[i - 1].rotations)
      const next = comboSegmentLabel(legs[i].type, legs[i].rotations)
      return {
        severity: 'block',
        message: `${next} can't follow ${prev} directly — needs a connector (e.g. 1Eu)`,
      }
    }
  }
  return null
}

export function comboInternalLegsValid(code: string): boolean {
  return validateComboInternalLegs(code)?.severity !== 'block'
}

const SECOND_LEG_PROBE_TYPES: JumpType[] = ['T', 'S', 'Lo', 'F', 'Lz', 'A']

function legSpecified(seg: JumpSegment): seg is { rotations: number; type: JumpType } {
  return seg.type != null && seg.rotations != null
}

function hasValidDirectSecondLeg(completedLegs: JumpSegment[]): boolean {
  return SECOND_LEG_PROBE_TYPES.some((type) => {
    const code = buildJumpFromSegments([...completedLegs, { type, rotations: 1 }])
    return comboInternalLegsValid(code)
  })
}

/**
 * When appending a combo leg, prefill 1Eu if a connector is required before the next jump.
 * Flip-first combos (e.g. 3F+1Eu+3S) always suggest Euler on + even when 3F+1T is valid.
 */
export function suggestComboConnectorSegment(
  completedLegs: JumpSegment[],
): JumpSegment | null {
  if (!completedLegs.length || !completedLegs.every(legSpecified)) return null
  if (hasValidDirectSecondLeg(completedLegs)) {
    if (completedLegs.length === 1 && completedLegs[0].type === 'F') {
      return { type: 'Eu', rotations: 1 }
    }
    return null
  }
  return { type: 'Eu', rotations: 1 }
}

/** Analyze a jump placement against the prior timeline element and internal combo legs. */
export function analyzePlacementPhysics(
  priorEvent: ProgramEvent | null,
  payload: Pick<PlacementPayload, 'code' | 'mode'>,
): PlacementPhysicsHint | null {
  if (payload.mode !== 'jump') return null

  const legs = parseJumpLegs(payload.code)
  if (!legs.length) return null

  const internal = validateComboInternalLegs(payload.code)
  if (internal) return internal

  const first = legs[0]
  const firstTakeoff = takeoffForJumpType(first.type)
  if (!firstTakeoff) return null

  if (!priorEvent) {
    if (first.type === 'Lz') {
      return {
        severity: 'info',
        message: 'Lutz needs a long LBO backward approach — plan corner-to-corner glide',
      }
    }
    if (first.type === 'A') {
      return {
        severity: 'info',
        message: 'Axel is the only forward takeoff (LFO) — plan crossovers and a step forward',
      }
    }
    return null
  }

  const priorExit = inferExitFootEdge(priorEvent)
  if (!priorExit) return null

  if (!footEdgesMatch(priorExit, firstTakeoff)) {
    const need = formatFootEdge(firstTakeoff)
    const from = formatFootEdge(priorExit)
    const approach = jumpApproachNote(first.type)
    const tail = approach ? ` Typical: ${approach}.` : ' Insert steps or crossovers to set up.'
    return {
      severity: 'warn',
      message: `${comboSegmentLabel(first.type, first.rotations)} needs ${need} — prior exits ${from}.${tail}`,
    }
  }

  if (first.type === 'Lz') {
    return {
      severity: 'info',
      message: 'Prior exits RBO — room for crossovers into a long LBO Lutz approach',
    }
  }

  if (first.type === 'T' || first.type === 'Lo') {
    return {
      severity: 'info',
      message: 'Takeoff matches prior RBO landing — valid combination entry',
    }
  }

  return null
}

export function physicsHintClass(severity: PhysicsHintSeverity): string {
  if (severity === 'block') return 'physics-block'
  if (severity === 'warn') return 'physics-warn'
  return 'physics-info'
}
