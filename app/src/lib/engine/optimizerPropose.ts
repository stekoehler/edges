/** Per-slot optimizer proposals — read-only; apply via updateElement only. */

import { requirePersonalization } from '../governance/featureGate'
import { analyzePlacementPhysics, type PhysicsHintSeverity } from '../studio/placementPhysics'
import { priorEventForInsert } from '../studio/placementTiming'
import { programElementsPlacementComplete } from '../studio/placement'
import { candidatesForSlot } from '../studio/rosterCandidates'
import type { AthleteProfile } from '../types-athlete'
import type { ProgramDocument, ProgramEvent } from '../types'
import { checkCompliance } from './compliance'
import { elementEv, rosterEntryForCode, type EstimateConfidence, type EvTier } from './evModel'
import { resolveProfile } from '../data/registry'

export type { EstimateConfidence, EvTier }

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
}

function cloneDoc(doc: ProgramDocument): ProgramDocument {
  return JSON.parse(JSON.stringify(doc)) as ProgramDocument
}

function failMessages(findings: ReturnType<typeof checkCompliance>): Set<string> {
  return new Set(findings.filter((f) => f.status === 'FAIL').map((f) => f.message))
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

  const baselineFails = failMessages(checkCompliance(doc, profile))

  const cloned = cloneDoc(doc)
  const target = cloned.events.find((e) => e.id === eventId)
  if (!target?.element) return { compliant: false, note: 'Event not found' }
  target.element.code = candidateCode

  const newFails = checkCompliance(cloned, profile)
    .filter((f) => f.status === 'FAIL' && !baselineFails.has(f.message))
    .map((f) => f.message)

  if (!newFails.length) return { compliant: true }
  return { compliant: false, note: newFails[0] }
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

export function proposeSlotAlternatives(
  doc: ProgramDocument,
  profile: AthleteProfile,
  eventId: string,
): SlotProposal[] {
  requirePersonalization('OPTIMIZER', profile)

  const target = doc.events.find((e) => e.id === eventId)
  if (!target?.element) return []

  const currentCode = target.element.code
  const prior = priorEventForInsert(doc.events, target.time.startSec)
  const elementType = target.element.type ?? ''

  const currentEntry = rosterEntryForCode(profile, currentCode)
  const { ev: currentEv } = elementEv(currentCode, currentEntry, doc, profile)

  const proposals: SlotProposal[] = []
  for (const code of candidatesForSlot(profile, target)) {
    const physics = physicsForCandidate(prior, code, elementType)
    if (physics.severity === 'block' && code !== currentCode) continue

    const entry = rosterEntryForCode(profile, code)
    const { ev, confidence, evTier } = elementEv(code, entry, doc, profile)
    const { compliant, note, deferred } = checkSwapCompliance(doc, eventId, code)

    proposals.push({
      code,
      absoluteEv: Math.round(ev * 100) / 100,
      deltaEv: Math.round((ev - currentEv) * 100) / 100,
      confidence,
      evTier,
      compliant,
      ...(deferred ? { complianceDeferred: true } : {}),
      ...(note ? { complianceNote: note } : {}),
      ...(physics.severity ? { physicsSeverity: physics.severity } : {}),
      ...(physics.message ? { physicsMessage: physics.message } : {}),
    })
  }

  proposals.sort((a, b) => b.deltaEv - a.deltaEv || b.absoluteEv - a.absoluteEv)
  return proposals
}
