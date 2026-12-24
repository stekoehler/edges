import type { Finding, ProgramDocument } from '../types'
import type { AthleteProfile } from '../types-athlete'
import { resolveProfile, type RequirementsProfile } from '../data/registry'
import { formatDecimal } from '../studio/formatNumber'
import {
  isAxel,
  matchSpinCodes,
  scoredElements,
  soloJumpCodes,
  spinAbbrev,
  stripSigns,
} from './complianceHelpers'
import { checkComplianceOverlay } from './complianceOverlay'
import { evaluateAgeEligibility } from './compliance/ageEligibility'
import { evaluateJumpCombination } from './compliance/jumpCombo'
import { evaluateEulerSpCombo, evaluateJumpLayout } from './compliance/jumpLayout'
import { evaluateJumpRepeatCaps } from './compliance/jumpRepeatCaps'
import { evaluateJumpSequence } from './compliance/jumpSequence'
import { evaluateSoloJumpSlots } from './compliance/soloJumpSlots'
import { evaluateSpinPositions } from './compliance/spinPositions'
import { evaluateStepSequenceRequirements } from './compliance/stepSequenceRequirements'
import { jumpLegsFromProgram } from './jumpVarietyBonus'

export {
  isAxel,
  matchSpinCodes,
  scoredElements,
  soloJumpCodes,
  spinAbbrev,
  stripSigns,
} from './complianceHelpers'

export function checkCompliance(
  doc: ProgramDocument,
  profile?: RequirementsProfile | null,
  athleteProfile?: AthleteProfile | null,
): Finding[] {
  const resolved = profile ?? resolveProfile(doc)
  const findings: Finding[] = []

  if (!resolved) {
    return [
      {
        status: 'FAIL',
        message: doc.ruleset?.id
          ? `No requirements profile registered for ruleset ${doc.ruleset.id}.`
          : 'Program has no ruleset.id — cannot check compliance.',
        source: 'base',
      },
    ]
  }

  const ok = (message: string) => findings.push({ status: 'PASS', message, source: 'base' })
  const err = (message: string) => findings.push({ status: 'FAIL', message, source: 'base' })

  const els = scoredElements(doc)

  const d = doc.music.durationSec
  const tgt = resolved.durationSec
  const dLabel = formatDecimal(d, 1)
  const tgtLabel = formatDecimal(tgt.target, 1)
  const tolLabel = formatDecimal(tgt.toleranceSec, 1)
  if (Math.abs(d - tgt.target) <= tgt.toleranceSec) {
    ok(`Duration ${dLabel}s within ${tgtLabel}±${tolLabel}s.`)
  } else {
    err(`Duration ${dLabel}s outside ${tgtLabel}±${tolLabel}s.`)
  }

  const jp = resolved.jumps ?? {}
  const jumpPasses = els.filter((e) =>
    ['jump', 'jump_combo', 'jump_sequence'].includes(e.element!.type ?? ''),
  )
  if (jp.passes !== undefined && jp.passesAreMaximum) {
    const n = jumpPasses.length
    if (n > jp.passes) err(`${n} jump elements; maximum ${jp.passes} allowed.`)
    else if (n < jp.passes) findings.push({ status: 'WARN', message: `${n} of ${jp.passes} jump elements used.`, source: 'base' })
    else ok(`${n} jump elements (maximum ${jp.passes}).`)
  } else if (jp.passes !== undefined) {
    if (jumpPasses.length === jp.passes) ok(`${jumpPasses.length} jumping passes (need ${jp.passes}).`)
    else err(`${jumpPasses.length} jumping passes; profile requires ${jp.passes}.`)
  }

  const soloJumps = soloJumpCodes(doc)
  const reqAxel = jp.requiredAxel
  if (reqAxel?.axelType) {
    // Check individual jump legs, not raw pass codes — a combo code like "1A+1Eu+2S"
    // doesn't itself end in "A" even though its first leg is an Axel.
    const legs = jumpLegsFromProgram(doc)
    if (legs.some((c) => isAxel(c))) ok('Axel type jump present.')
    else err('Axel type jump required.')
  } else if (reqAxel?.code) {
    // Same reasoning as the axelType branch above — a required Axel can legally be embedded
    // as the first leg of the jump combination, so check individual legs, not raw pass codes.
    const legs = jumpLegsFromProgram(doc)
    const axelLegs = legs.filter(isAxel)
    if (legs.some((c) => stripSigns(c) === reqAxel.code)) ok(`Required ${reqAxel.code} present.`)
    else if (axelLegs.length) err(`Axel present (${JSON.stringify(axelLegs)}) but profile requires exactly ${reqAxel.code}.`)
    else err(`Required ${reqAxel.code} missing.`)
  }

  findings.push(...evaluateSoloJumpSlots(doc, resolved))

  if (jp.soloNonAxel) {
    const minN = jp.soloNonAxel.min ?? 1
    const nonAxel = soloJumps.filter((c) => !isAxel(c))
    if (nonAxel.length >= minN) ok(`Solo non-Axel jump present (${JSON.stringify(nonAxel)}).`)
    else err(`Need at least ${minN} solo non-Axel jump(s).`)
  }

  if (jp.combination?.count !== undefined) {
    const structuredCombo =
      jp.combination.legs != null ||
      jp.combination.patterns?.length ||
      jp.combination.secondJump ||
      jp.combination.forbidRepeatOf?.length ||
      jp.combination.forbidTypes?.length
    if (structuredCombo) {
      findings.push(...evaluateJumpCombination(doc, resolved))
    } else {
      const combos = els
        .filter((e) => e.element?.type === 'jump_combo')
        .map((e) => e.element!.code)
      if (combos.length === jp.combination.count) {
        ok(`${combos.length} combination(s) (${JSON.stringify(combos)}).`)
      } else {
        err(`${combos.length} combination(s); profile requires ${jp.combination.count}.`)
      }
    }
  }

  if (jp.layout) {
    findings.push(...evaluateJumpLayout(doc, resolved))
  }
  findings.push(...evaluateEulerSpCombo(doc, resolved))
  if (jp.sequence) {
    findings.push(...evaluateJumpSequence(doc, resolved))
  }
  if (jp.repeatCaps) {
    findings.push(...evaluateJumpRepeatCaps(doc, resolved))
  }

  const sp = resolved.spins ?? {}
  const spinCodesList = els.filter((e) => e.element?.type === 'spin').map((e) => e.element!.code)
  if (sp.count !== undefined) {
    if (spinCodesList.length === sp.count) ok(`${spinCodesList.length} spins (need ${sp.count}).`)
    else err(`${spinCodesList.length} spins; profile requires ${sp.count}.`)
  }

  if (sp.distinctAbbrev) {
    const abbrevs = spinCodesList.map(spinAbbrev)
    if (new Set(abbrevs).size === abbrevs.length) ok(`Spins are distinct types (${JSON.stringify(abbrevs)}).`)
    else err(`Spins not all distinct: ${JSON.stringify(abbrevs)}.`)
  }

  for (const req of sp.requirements ?? []) {
    if (!req.match) continue
    const label = req.must ?? req.id
    if (matchSpinCodes(spinCodesList, req.match)) ok(`${label} present.`)
    else err(`${label} required but missing.`)
  }
  findings.push(...evaluateSpinPositions(spinCodesList, resolved))

  const stepNeed = resolved.sequences?.stepSequence?.count ?? 0
  const stepRule = resolved.sequences?.stepSequence
  if (stepRule?.requiredTurnPresets?.length) {
    findings.push(...evaluateStepSequenceRequirements(doc, resolved))
  } else if (stepNeed > 0) {
    const steps = els.filter((e) => e.element?.type === 'step_sequence').map((e) => e.element!.code)
    if (steps.length >= stepNeed) ok(`Step sequence present (${JSON.stringify(steps)}).`)
    else err(`Step sequence missing (need ${stepNeed}).`)
  }

  const choreoNeed = resolved.sequences?.choreoSequence?.count ?? 0
  if (choreoNeed > 0) {
    const choreo = els.filter((e) => e.element?.type === 'choreo_sequence').map((e) => e.element!.code)
    if (choreo.length >= choreoNeed) ok(`Choreographic sequence present (${JSON.stringify(choreo)}).`)
    else err(`Choreographic sequence missing (need ${choreoNeed}).`)
  }

  for (const [label, type, max, notPermitted] of [
    ['step sequence', 'step_sequence', stepRule?.max, resolved.notPermitted?.stepSequence],
    [
      'choreographic sequence',
      'choreo_sequence',
      resolved.sequences?.choreoSequence?.max,
      resolved.notPermitted?.choreoSequence,
    ],
  ] as const) {
    const count = els.filter((e) => e.element?.type === type).length
    if (notPermitted) {
      if (count) err(`${label[0].toUpperCase()}${label.slice(1)} present — not permitted in this program.`)
      else ok(`No ${label} (correct for this program).`)
    } else if (max !== undefined && count > max) {
      err(`${count} ${label}s; maximum ${max} allowed.`)
    }
  }

  const elSpec = resolved.elements ?? {}
  if (elSpec.passes !== undefined) {
    if (els.length === elSpec.passes) ok(`${els.length} scored elements (need ${elSpec.passes}).`)
    else err(`${els.length} scored elements; profile requires ${elSpec.passes}.`)
  }
  for (const [type, minN] of Object.entries(elSpec.typeMins ?? {})) {
    const count = els.filter((e) => e.element?.type === type).length
    if (count >= minN) ok(`At least ${minN} ${type} (${count}).`)
    else err(`Need at least ${minN} ${type}; found ${count}.`)
  }

  findings.push(...checkComplianceOverlay(doc))
  findings.push(...evaluateAgeEligibility(doc, resolved, athleteProfile))
  return findings
}

export function isCompliant(findings: Finding[]): boolean {
  return !findings.some((f) => f.status === 'FAIL')
}
