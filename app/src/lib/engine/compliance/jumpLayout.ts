/** FS jump layout — combo/sequence counts, Euler limits. */

import type { RequirementsProfile } from '../../data/registry'
import type { Finding, ProgramDocument } from '../../types'
import { jumpPassElements } from '../complianceHelpers'
import {
  eulerLegCount,
  isComboElement,
  isSequenceElement,
  listedLegs,
} from '../jumpLegs'

function classifyMultiJump(doc: ProgramDocument) {
  const combos: { code: string }[] = []
  const sequences: { code: string }[] = []
  for (const e of jumpPassElements(doc)) {
    const type = e.element?.type
    const code = e.element?.code ?? ''
    if (!code.includes('+')) continue
    if (isSequenceElement(type, code)) {
      sequences.push({ code })
    } else if (isComboElement(type, code)) {
      combos.push({ code })
    }
  }
  return { combos, sequences }
}

export function evaluateJumpLayout(
  doc: ProgramDocument,
  profile: RequirementsProfile,
): Finding[] {
  const layoutRule = profile.jumps?.layout
  if (!layoutRule?.alternatives?.length) return []

  const findings: Finding[] = []
  const ok = (message: string) => findings.push({ status: 'PASS', message, source: 'base' })
  const fail = (message: string) => findings.push({ status: 'FAIL', message, source: 'base' })
  const warn = (message: string) => findings.push({ status: 'WARN', message, source: 'base' })

  const { combos, sequences } = classifyMultiJump(doc)
  const eulerRule = profile.jumps?.euler
  const comboLegRule = profile.jumps?.comboLegs
  const seqRule = profile.jumps?.sequence

  const matches = layoutRule.alternatives.some(
    (alt) => alt.combos === combos.length && alt.sequences === sequences.length,
  )
  if (!matches) {
    const opts = layoutRule.alternatives
      .map((a) =>
        a.sequences
          ? `${a.combos} combo(s) + ${a.sequences} sequence(s)`
          : `${a.combos} combo(s)`,
      )
      .join(' or ')
    fail(
      `Jump layout — ${combos.length} combo(s) and ${sequences.length} sequence(s); must be ${opts}.`,
    )
    return findings
  }

  ok(
    `Jump layout — ${combos.length} combo(s) and ${sequences.length} sequence(s) match profile.`,
  )

  let eulerTotal = 0
  for (const e of jumpPassElements(doc)) {
    const code = e.element?.code ?? ''
    if (!code.includes('+')) continue
    eulerTotal += eulerLegCount(code)
    if (eulerLegCount(code) > 0) {
      warn('Euler — no change of foot after Euler; verify on ice.')
    }
  }

  const maxEu = eulerRule?.maxPerProgram
  if (maxEu != null && eulerTotal > maxEu) {
    fail(`Euler — ${eulerTotal} in program; maximum ${maxEu} allowed.`)
    return findings
  }
  if (eulerTotal > 0 && maxEu != null) {
    ok(`Euler — ${eulerTotal} half-loop(s) in program (max ${maxEu}).`)
  }

  const usesComboSeqLayout = sequences.length === 1 && combos.length === 1
  if (usesComboSeqLayout && layoutRule.alternatives.some((a) => a.comboWithoutEuler)) {
    const comboCode = combos[0]?.code ?? ''
    if (eulerLegCount(comboCode) > 0) {
      fail('Jump layout — combo+sequence pattern requires combo without Euler.')
      return findings
    }
  }

  if (eulerRule?.forbidInSpCombo) {
    for (const { code } of combos) {
      if (eulerLegCount(code) > 0) {
        fail(`Euler — forbidden in SP jump combination (${code}).`)
        return findings
      }
    }
  }

  const comboMin = comboLegRule?.min ?? 2
  const comboMax = comboLegRule?.max ?? 2
  const pairedMax = seqRule?.maxLegsWhenPairedWithThree ?? 2

  for (const { code } of combos) {
    const legs = listedLegs(code)
    let effMax = usesComboSeqLayout ? Math.max(comboMax, 3) : comboMax
    if (usesComboSeqLayout) {
      const seqLegs = listedLegs(sequences[0]?.code ?? '').length
      if (seqLegs >= 3) effMax = pairedMax
      else if (legs.length >= 3) {
        if (seqLegs > pairedMax) {
          fail(`Jump sequence — ${seqLegs} listed legs; max ${pairedMax} when combo has 3 jumps.`)
          return findings
        }
      }
    }
    if (legs.length < comboMin || legs.length > effMax) {
      fail(`Jump combination — ${legs.length} listed legs in ${code}; require ${comboMin}–${effMax}.`)
      return findings
    }
  }

  for (const { code } of sequences) {
    const legs = listedLegs(code)
    const seqMin = seqRule?.legs?.min ?? 2
    const seqMax = seqRule?.legs?.max ?? 2
    let effMax = usesComboSeqLayout ? Math.max(seqMax, 3) : seqMax
    if (usesComboSeqLayout) {
      const comboLegs = listedLegs(combos[0]?.code ?? '').length
      if (comboLegs >= 3) effMax = pairedMax
      else if (legs.length >= 3) {
        if (comboLegs > pairedMax) {
          fail(`Jump combination — ${comboLegs} listed legs; max ${pairedMax} when sequence has 3 jumps.`)
          return findings
        }
      }
    }
    if (legs.length < seqMin || legs.length > effMax) {
      fail(`Jump sequence — ${legs.length} listed legs in ${code}; require ${seqMin}–${effMax}.`)
      return findings
    }
  }

  return findings
}

/** SP-only Euler forbid when no layout block but euler.forbidInSpCombo set. */
export function evaluateEulerSpCombo(
  doc: ProgramDocument,
  profile: RequirementsProfile,
): Finding[] {
  const eulerRule = profile.jumps?.euler
  if (!eulerRule?.forbidInSpCombo || profile.jumps?.layout) return []

  const findings: Finding[] = []
  const fail = (message: string) => findings.push({ status: 'FAIL', message, source: 'base' })

  for (const e of jumpPassElements(doc)) {
    const code = e.element?.code ?? ''
    if (isComboElement(e.element?.type, code) && eulerLegCount(code) > 0) {
      fail(`Euler — forbidden in SP jump combination (${code}).`)
      return findings
    }
  }
  return findings
}
