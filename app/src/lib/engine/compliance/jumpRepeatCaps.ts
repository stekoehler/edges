/** Jump repeat and rotation caps — Comm 2770 §2.1–2.3. */

import type { RequirementsProfile } from '../../data/registry'
import type { Finding, ProgramDocument } from '../../types'
import { jumpPassElements } from '../complianceHelpers'
import { isComboElement, isSequenceElement, listedLegs, parseComboLegs } from '../jumpLegs'

interface JumpExecution {
  type: string
  rotations: number
  key: string
  inMulti: boolean
}

function collectExecutions(doc: ProgramDocument): JumpExecution[] {
  const out: JumpExecution[] = []
  for (const e of jumpPassElements(doc)) {
    const type = e.element?.type
    const code = e.element?.code ?? ''
    if (type === 'jump') {
      const legs = parseComboLegs(code).filter((l) => l.type && l.type !== 'Eu')
      for (const leg of legs) {
        out.push({
          type: leg.type,
          rotations: leg.rotations,
          key: `${leg.rotations}${leg.type}`,
          inMulti: false,
        })
      }
    } else if (isComboElement(type, code) || isSequenceElement(type, code)) {
      for (const leg of listedLegs(code)) {
        out.push({
          type: leg.type,
          rotations: leg.rotations,
          key: `${leg.rotations}${leg.type}`,
          inMulti: true,
        })
      }
    }
  }
  return out
}

export function evaluateJumpRepeatCaps(
  doc: ProgramDocument,
  profile: RequirementsProfile,
): Finding[] {
  const caps = profile.jumps?.repeatCaps
  if (!caps) return []

  const findings: Finding[] = []
  const ok = (message: string) => findings.push({ status: 'PASS', message, source: 'base' })
  const fail = (message: string) => findings.push({ status: 'FAIL', message, source: 'base' })

  const executions = collectExecutions(doc)
  if (!executions.length) return findings

  const maxRot = caps.maxRotations
  if (maxRot != null) {
    const over = executions.filter((e) => e.rotations > maxRot)
    if (over.length) {
      const label = maxRot === 2 ? 'Triple/quadruple' : 'Quadruple'
      fail(`${label} jump not permitted — ${over[0].key} exceeds max ${maxRot} rotations.`)
      return findings
    }
    ok(`Jump rotations — all within max ${maxRot} rotations.`)
  }

  if (caps.forbidQuadruple) {
    const quad = executions.filter((e) => e.rotations >= 4)
    if (quad.length) {
      fail(`Quadruple jump not permitted — ${quad[0].key}.`)
      return findings
    }
  }

  if (caps.forbidQuintInMulti) {
    const quint = executions.find((e) => e.inMulti && e.rotations >= 5)
    if (quint) {
      fail(`Quintuple jump ${quint.key} — allowed as a solo jump only, not in a combination or sequence.`)
      return findings
    }
  }

  const basic = caps.basicRepeat
  if (basic) {
    const singles = executions.filter((e) => e.rotations === 1)
    const doubles = executions.filter((e) => e.rotations === 2)
    const singleKeys = new Set(singles.map((e) => e.key))
    const doubleKeys = new Set(doubles.map((e) => e.key))
    let singleRepeat = 0
    let doubleRepeat = 0
    for (const key of singleKeys) {
      const n = singles.filter((e) => e.key === key).length
      if (n > 2) {
        fail(`Jump repeat — ${key} appears ${n}×; maximum 2.`)
        return findings
      }
      if (n === 2) singleRepeat++
    }
    for (const key of doubleKeys) {
      const n = doubles.filter((e) => e.key === key).length
      if (n > 2) {
        fail(`Jump repeat — ${key} appears ${n}×; maximum 2.`)
        return findings
      }
      if (n === 2) doubleRepeat++
    }
    if (singleRepeat > (basic.oneSingle ?? 1)) {
      fail(`Jump repeat — more than one single jump type repeated (max ${basic.oneSingle}).`)
      return findings
    }
    if (doubleRepeat > (basic.oneDouble ?? 1)) {
      fail(`Jump repeat — more than one double jump type repeated (max ${basic.oneDouble}).`)
      return findings
    }
    ok('Jump repeat — basic novice repeat rules satisfied.')
  }

  if (caps.maxPerType != null) {
    const byType = new Map<string, number>()
    for (const e of executions) {
      byType.set(e.type, (byType.get(e.type) ?? 0) + 1)
    }
    for (const [t, n] of byType) {
      if (n > caps.maxPerType) {
        fail(`Jump type ${t} appears ${n}× (max ${caps.maxPerType}).`)
        return findings
      }
    }
    ok(`Jump types — each type at most ${caps.maxPerType}×.`)
  }

  if (caps.maxExecutionsSameJump != null) {
    const byKey = new Map<string, number>()
    for (const e of executions) {
      if (e.rotations < (caps.maxExecutionsMinRotations ?? 0)) continue
      byKey.set(e.key, (byKey.get(e.key) ?? 0) + 1)
    }
    for (const [key, n] of byKey) {
      if (n > caps.maxExecutionsSameJump) {
        fail(`Jump ${key} executed ${n}× (max ${caps.maxExecutionsSameJump}).`)
        return findings
      }
    }
    ok(`Jump executions — each jump at most ${caps.maxExecutionsSameJump}×.`)
  }

  for (const [label, minRotations, max] of [
    ['triple or quadruple', 3, caps.maxRepeatedTriplesUp],
    ['quadruple', 4, caps.maxRepeatedQuadsUp],
  ] as const) {
    if (max == null) continue
    const keys = executions.filter((e) => e.rotations >= minRotations).map((e) => e.key)
    const repeated = [...new Set(keys.filter((key, i) => keys.indexOf(key) !== i))]
    if (repeated.length > max) {
      fail(`Jump repeat — ${repeated.length} ${label} jumps repeated (${repeated.join(', ')}); maximum ${max}.`)
      return findings
    }
    ok(`Jump repeat — ${repeated.length} ${label} jumps repeated (maximum ${max}).`)
  }

  if (caps.tripleRepeatInMulti != null) {
    const soloTriples = new Set(
      executions.filter((e) => !e.inMulti && e.rotations >= 3).map((e) => e.key),
    )
    let repeatsInMulti = 0
    for (const e of executions) {
      if (e.inMulti && e.rotations >= 3 && soloTriples.has(e.key)) {
        repeatsInMulti++
      }
    }
    if (repeatsInMulti > caps.tripleRepeatInMulti) {
      fail(
        `Triple repeat in combo/sequence — ${repeatsInMulti} repeated triple legs (max ${caps.tripleRepeatInMulti}).`,
      )
      return findings
    }
  }

  return findings
}
