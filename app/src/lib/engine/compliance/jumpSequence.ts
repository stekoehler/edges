/** Jump sequence content rules — axel position, leg count. */

import type { RequirementsProfile } from '../../data/registry'
import type { Finding, ProgramDocument } from '../../types'
import { jumpPassElements } from '../complianceHelpers'
import { isSequenceElement, listedLegs } from '../jumpLegs'

export function evaluateJumpSequence(
  doc: ProgramDocument,
  profile: RequirementsProfile,
): Finding[] {
  const seqRule = profile.jumps?.sequence
  if (!seqRule) return []

  const findings: Finding[] = []
  const ok = (message: string) => findings.push({ status: 'PASS', message, source: 'base' })
  const fail = (message: string) => findings.push({ status: 'FAIL', message, source: 'base' })

  const sequences = jumpPassElements(doc).filter((e) =>
    isSequenceElement(e.element?.type, e.element?.code ?? ''),
  )

  if (!sequences.length) {
    if (profile.jumps?.layout?.alternatives?.some((a) => a.sequences > 0)) {
      return findings
    }
    return findings
  }

  const axelPositions = seqRule.axelPositions ?? [2]
  const minL = seqRule.legs?.min ?? 2
  const maxL = seqRule.legs?.max ?? 2

  for (const seq of sequences) {
    const code = seq.element?.code ?? ''
    const legs = listedLegs(code)
    if (legs.length < minL || legs.length > maxL) {
      fail(`Jump sequence — ${legs.length} listed legs in ${code}; require ${minL}–${maxL}.`)
      continue
    }

    const axelAt = legs
      .map((leg, i) => (leg.type === 'A' ? i + 1 : -1))
      .filter((i) => i > 0)
    const validAxel = axelPositions.some((pos) => axelAt.includes(pos))
    if (!validAxel) {
      fail(
        `Jump sequence — axel must be in position ${axelPositions.join(' or ')}; found ${code}.`,
      )
      continue
    }
    ok(`Jump sequence — ${code}; axel in required position.`)
  }

  return findings
}
