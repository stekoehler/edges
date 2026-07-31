/** Per-slot optimizer proposals — read-only; apply via updateElement / turn swap only. */

import { requirePersonalization } from '../governance/featureGate'
import {
  applyStepSequenceSync,
  childTurnsForSequence,
  isCompileableTurnEvent,
  isCompiledStepSequence,
  turnCodeFromEvent,
} from '../engine/stepSequence'
import { analyzePlacementPhysics, type PhysicsHintSeverity } from '../studio/placementPhysics'
import { priorEventForInsert } from '../studio/placementTiming'
import { programElementsPlacementComplete } from '../studio/placement'
import { candidatesForSlot, isKnownRosterCode } from '../studio/rosterCandidates'
import { turnCodesFromCatalogue } from '../studio/turnCandidates'
import type { AthleteProfile } from '../types-athlete'
import type { ProgramDocument, ProgramEvent } from '../types'
import { checkCompliance } from './compliance'
import {
  varietyBonusNote,
  varietyBonusPoints,
  varietyProgress,
} from './jumpVarietyBonus'
import {
  achievementBonusNote,
  achievementBonusPoints,
  achievementProgress,
} from './jumpAchievementBonus'
import { elementEv, rosterEntryForCode, type EstimateConfidence, type EvTier } from './evModel'
import { resolveProfile } from '../data/registry'

export type { EstimateConfidence, EvTier }

export interface TurnSwapAction {
  turnEventId: string
  fromCode: string
  toCode: string
}

export interface SlotProposal {
  code: string
  absoluteEv: number
  deltaEv: number
  confidence: EstimateConfidence
  evTier: EvTier
  compliant: boolean
  complianceNote?: string
  /** Compliance not evaluated — elements still off-ice. */
  complianceDeferred?: boolean
  physicsSeverity?: PhysicsHintSeverity
  physicsMessage?: string
  /** Apply path for turn-aware proposals — swaps a linked movement turn. */
  turnSwap?: TurnSwapAction
  /** Derived StSq/ChSq code after the swap (container-level scoring). */
  derivedCode?: string
  /** Human-readable swap line, e.g. "turn 2: Ro→Br". */
  detail?: string
  /** Variety jump bonus opportunity — scoring hint, not compliance. */
  bonusNote?: string
}

function cloneDoc(doc: ProgramDocument): ProgramDocument {
  return JSON.parse(JSON.stringify(doc)) as ProgramDocument
}

function formatComplianceNote(message: string, source?: string): string {
  if (source === 'overlay') return `Custom profile: ${message}`
  return message
}

function newFailNotes(
  findings: ReturnType<typeof checkCompliance>,
  baselineFails: Set<string>,
): string[] {
  return findings
    .filter((f) => f.status === 'FAIL' && !baselineFails.has(f.message))
    .map((f) => formatComplianceNote(f.message, f.source))
}

function containerIdForTurn(doc: ProgramDocument, turn: ProgramEvent): string | null {
  const ref = turn.stepSequenceRef
  if (!ref) return null
  const container = doc.events.find((e) => e.id === ref && e.element?.type === 'step_sequence')
  return container ? ref : null
}

function derivedContainerEv(
  doc: ProgramDocument,
  profile: AthleteProfile,
  containerId: string,
): { code: string; ev: number; confidence: EstimateConfidence; evTier: EvTier } {
  const container = doc.events.find((e) => e.id === containerId)
  const code = container?.element?.code ?? 'StSqB'
  const entry = rosterEntryForCode(profile, code)
  const { ev, confidence, evTier } = elementEv(code, entry, doc, profile)
  return { code, ev, confidence, evTier }
}

function simulateTurnSwap(
  doc: ProgramDocument,
  turnEventId: string,
  toCode: string,
): ProgramDocument {
  const cloned = cloneDoc(doc)
  cloned.events = cloned.events.map((e) => {
    if (e.id !== turnEventId) return e
    return {
      ...e,
      label: toCode,
      element: e.element
        ? { ...e.element, code: toCode }
        : { code: toCode, type: 'step_turn' as const },
    }
  })
  return applyStepSequenceSync(cloned)
}

function checkTurnSwapCompliance(
  doc: ProgramDocument,
  containerId: string,
  turnEventId: string,
  toCode: string,
): { compliant: boolean; note?: string; deferred?: boolean } {
  const profile = resolveProfile(doc)
  if (!profile) return { compliant: false, note: 'No requirements profile' }

  if (!programElementsPlacementComplete(doc)) {
    return { compliant: true, deferred: true }
  }

  const baselineFails = new Set(
    checkCompliance(doc, profile)
      .filter((f) => f.status === 'FAIL')
      .map((f) => f.message),
  )
  const swapped = simulateTurnSwap(doc, turnEventId, toCode)
  const newFails = newFailNotes(checkCompliance(swapped, profile), baselineFails)

  if (!newFails.length) return { compliant: true }
  return { compliant: false, note: newFails[0] }
}

export function checkSwapCompliance(
  doc: ProgramDocument,
  eventId: string,
  candidateCode: string,
): { compliant: boolean; note?: string; deferred?: boolean } {
  const profile = resolveProfile(doc)
  if (!profile) return { compliant: false, note: 'No requirements profile' }

  if (!programElementsPlacementComplete(doc)) {
    return { compliant: true, deferred: true }
  }

  const baselineFails = new Set(
    checkCompliance(doc, profile)
      .filter((f) => f.status === 'FAIL')
      .map((f) => f.message),
  )

  const cloned = cloneDoc(doc)
  const target = cloned.events.find((e) => e.id === eventId)
  if (!target?.element) return { compliant: false, note: 'Event not found' }
  target.element.code = candidateCode

  const newFails = newFailNotes(checkCompliance(cloned, profile), baselineFails)

  if (!newFails.length) return { compliant: true }
  return { compliant: false, note: newFails[0] }
}

function simulateElementSwap(
  doc: ProgramDocument,
  eventId: string,
  candidateCode: string,
): ProgramDocument {
  const cloned = cloneDoc(doc)
  const target = cloned.events.find((e) => e.id === eventId)
  if (target?.element) target.element.code = candidateCode
  return cloned
}

function bonusDelta(
  doc: ProgramDocument,
  swapped: ProgramDocument,
  requirementsProfile: NonNullable<ReturnType<typeof resolveProfile>>,
): { delta: number; note?: string } {
  let delta = 0
  const notes: string[] = []

  const varietyConfig = requirementsProfile.jumps?.varietyBonus
  if (varietyConfig) {
    const before = varietyProgress(doc, requirementsProfile)
    const after = varietyProgress(swapped, requirementsProfile)
    delta += varietyBonusPoints(swapped, requirementsProfile) - varietyBonusPoints(doc, requirementsProfile)
    const note = varietyBonusNote(before, after, varietyConfig.points ?? 0)
    if (note) notes.push(note)
  }

  const achievementConfig = requirementsProfile.jumps?.achievementBonus
  if (achievementConfig) {
    const before = achievementProgress(doc, requirementsProfile)
    const after = achievementProgress(swapped, requirementsProfile)
    delta +=
      achievementBonusPoints(swapped, requirementsProfile) -
      achievementBonusPoints(doc, requirementsProfile)
    const note = achievementBonusNote(before, after)
    if (note) notes.push(note)
  }

  return { delta, note: notes.length ? notes.join('; ') : undefined }
}

function varietyBonusDelta(
  doc: ProgramDocument,
  swapped: ProgramDocument,
  requirementsProfile: NonNullable<ReturnType<typeof resolveProfile>>,
): { delta: number; note?: string } {
  return bonusDelta(doc, swapped, requirementsProfile)
}

function physicsForCandidate(
  prior: ProgramEvent | null,
  code: string,
  elementType: string,
): { severity?: PhysicsHintSeverity; message?: string } {
  if (!elementType.includes('jump')) return {}
  const hint = analyzePlacementPhysics(prior, { code, mode: 'jump' })
  if (!hint) return {}
  return { severity: hint.severity, message: hint.message }
}

function proposalKey(proposal: SlotProposal): string {
  if (proposal.turnSwap) {
    return `${proposal.turnSwap.turnEventId}:${proposal.turnSwap.toCode}`
  }
  return proposal.code
}

function buildTurnSwapProposal(
  doc: ProgramDocument,
  profile: AthleteProfile,
  containerId: string,
  turn: ProgramEvent,
  turnIndex: number,
  toCode: string,
  currentEv: number,
  currentConfidence: EstimateConfidence,
  currentEvTier: EvTier,
): SlotProposal {
  const fromCode = turnCodeFromEvent(turn)
  const swapped = simulateTurnSwap(doc, turn.id, toCode)
  const derived = derivedContainerEv(swapped, profile, containerId)
  const { compliant, note, deferred } = checkTurnSwapCompliance(
    doc,
    containerId,
    turn.id,
    toCode,
  )

  return {
    code: derived.code,
    derivedCode: derived.code,
    detail: `turn ${turnIndex + 1}: ${fromCode}→${toCode}`,
    absoluteEv: Math.round(derived.ev * 100) / 100,
    deltaEv: Math.round((derived.ev - currentEv) * 100) / 100,
    confidence: derived.confidence ?? currentConfidence,
    evTier: derived.evTier ?? currentEvTier,
    compliant,
    turnSwap: { turnEventId: turn.id, fromCode, toCode },
    ...(deferred ? { complianceDeferred: true } : {}),
    ...(note ? { complianceNote: note } : {}),
  }
}

function proposeTurnAlternatives(
  doc: ProgramDocument,
  profile: AthleteProfile,
  turn: ProgramEvent,
  options?: { containerId?: string; children?: ProgramEvent[] },
): SlotProposal[] {
  const containerId = options?.containerId ?? containerIdForTurn(doc, turn)
  if (!containerId) return []

  const children = options?.children ?? childTurnsForSequence(doc.events, containerId)
  const turnIndex = children.findIndex((t) => t.id === turn.id)
  if (turnIndex < 0) return []

  const current = derivedContainerEv(doc, profile, containerId)
  const fromCode = turnCodeFromEvent(turn)
  const candidates = turnCodesFromCatalogue().filter((c) => c !== fromCode)

  const proposals: SlotProposal[] = []
  for (const toCode of candidates) {
    proposals.push(
      buildTurnSwapProposal(
        doc,
        profile,
        containerId,
        turn,
        turnIndex,
        toCode,
        current.ev,
        current.confidence,
        current.evTier,
      ),
    )
  }

  const seen = new Set<string>()
  return proposals
    .filter((p) => {
      const key = proposalKey(p)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => b.deltaEv - a.deltaEv || b.absoluteEv - a.absoluteEv)
}

function proposeCompiledStepSequenceAlternatives(
  doc: ProgramDocument,
  profile: AthleteProfile,
  containerId: string,
): SlotProposal[] {
  const children = childTurnsForSequence(doc.events, containerId)
  if (children.length < 2) return []

  const current = derivedContainerEv(doc, profile, containerId)
  const proposals: SlotProposal[] = []

  children.forEach((turn, index) => {
    const fromCode = turnCodeFromEvent(turn)
    for (const toCode of turnCodesFromCatalogue()) {
      if (toCode === fromCode) continue
      proposals.push(
        buildTurnSwapProposal(
          doc,
          profile,
          containerId,
          turn,
          index,
          toCode,
          current.ev,
          current.confidence,
          current.evTier,
        ),
      )
    }
  })

  const seen = new Set<string>()
  return proposals
    .filter((p) => {
      const key = proposalKey(p)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => b.deltaEv - a.deltaEv || b.absoluteEv - a.absoluteEv)
}

function proposeElementAlternatives(
  doc: ProgramDocument,
  profile: AthleteProfile,
  target: ProgramEvent,
): SlotProposal[] {
  const requirementsProfile = resolveProfile(doc)
  const currentCode = target.element!.code
  const prior = priorEventForInsert(doc.events, target.time.startSec)
  const elementType = target.element!.type ?? ''

  const currentEntry = rosterEntryForCode(profile, currentCode)
  const { ev: currentEv } = elementEv(currentCode, currentEntry, doc, profile)

  const proposals: SlotProposal[] = []
  for (const code of candidatesForSlot(profile, target)) {
    if (code !== currentCode && !isKnownRosterCode(profile, code, elementType)) continue

    const physics = physicsForCandidate(prior, code, elementType)
    if (physics.severity === 'block' && code !== currentCode) continue

    const entry = rosterEntryForCode(profile, code)
    const { ev, confidence, evTier } = elementEv(code, entry, doc, profile)
    const { compliant, note, deferred } = checkSwapCompliance(doc, target.id, code)

    const swapped = simulateElementSwap(doc, target.id, code)
    const bonus = requirementsProfile
      ? varietyBonusDelta(doc, swapped, requirementsProfile)
      : { delta: 0 as number, note: undefined as string | undefined }

    proposals.push({
      code,
      absoluteEv: Math.round((ev + bonus.delta) * 100) / 100,
      deltaEv: Math.round((ev - currentEv + bonus.delta) * 100) / 100,
      confidence,
      evTier,
      compliant,
      ...(deferred ? { complianceDeferred: true } : {}),
      ...(note ? { complianceNote: note } : {}),
      ...(bonus.note ? { bonusNote: bonus.note } : {}),
      ...(physics.severity ? { physicsSeverity: physics.severity } : {}),
      ...(physics.message ? { physicsMessage: physics.message } : {}),
    })
  }

  proposals.sort((a, b) => b.deltaEv - a.deltaEv || b.absoluteEv - a.absoluteEv)
  return proposals
}

export function proposeSlotAlternatives(
  doc: ProgramDocument,
  profile: AthleteProfile,
  eventId: string,
): SlotProposal[] {
  requirePersonalization('OPTIMIZER', profile)

  const target = doc.events.find((e) => e.id === eventId)
  if (!target) return []

  if (isCompileableTurnEvent(target)) {
    return proposeTurnAlternatives(doc, profile, target)
  }

  if (!target.element) return []

  if (
    target.element.type === 'step_sequence' &&
    isCompiledStepSequence(target, doc.events)
  ) {
    return proposeCompiledStepSequenceAlternatives(doc, profile, target.id)
  }

  return proposeElementAlternatives(doc, profile, target)
}
