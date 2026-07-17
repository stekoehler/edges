import type { Finding, ProgramDocument } from '../types'
import { juniorLadiesSpProfile } from './catalogue'

function stripSigns(code: string): string {
  return ['<<', '<', 'e', '!', 'q'].reduce((c, s) => c.replaceAll(s, ''), code)
}

function isAxel(code: string): boolean {
  return stripSigns(code).endsWith('A')
}

function abbrev(code: string): string {
  return code.replace(/[B1234]$/, '')
}

export function checkCompliance(doc: ProgramDocument, profile = juniorLadiesSpProfile): Finding[] {
  const findings: Finding[] = []
  const ok = (message: string) => findings.push({ status: 'PASS', message })
  const err = (message: string) => findings.push({ status: 'FAIL', message })

  const els = doc.events.filter((e) => e.kind === 'element' && e.element)

  const d = doc.music.durationSec
  const tgt = profile.durationSec
  if (Math.abs(d - tgt.target) <= tgt.toleranceSec) {
    ok(`Duration ${d}s within ${tgt.target}±${tgt.toleranceSec}s.`)
  } else {
    err(`Duration ${d}s outside ${tgt.target}±${tgt.toleranceSec}s.`)
  }

  const jp = profile.jumps
  const jumpPasses = els.filter((e) =>
    ['jump', 'jump_combo', 'jump_sequence'].includes(e.element!.type ?? ''),
  )
  if (jumpPasses.length === jp.passes) ok(`${jumpPasses.length} jumping passes (need ${jp.passes}).`)
  else err(`${jumpPasses.length} jumping passes; profile requires ${jp.passes}.`)

  const soloJumps = els.filter((e) => e.element?.type === 'jump').map((e) => e.element!.code)
  const axels = soloJumps.filter(isAxel)
  const req = jp.requiredAxel.code
  if (soloJumps.some((c) => stripSigns(c) === req)) ok(`Required ${req} present.`)
  else if (axels.length) err(`Axel present (${JSON.stringify(axels)}) but profile requires exactly ${req}.`)
  else err(`Required ${req} missing.`)

  const nonAxel = soloJumps.filter((c) => !isAxel(c))
  if (nonAxel.length) ok(`Solo non-Axel jump present (${JSON.stringify(nonAxel)}).`)
  else err('No solo non-Axel jump.')

  const combos = els
    .filter((e) => ['jump_combo', 'jump_sequence'].includes(e.element?.type ?? ''))
    .map((e) => e.element!.code)
  if (combos.length === jp.combination.count) ok(`${combos.length} combination/sequence (${JSON.stringify(combos)}).`)
  else err(`${combos.length} combination(s); profile requires ${jp.combination.count}.`)

  const sp = profile.spins
  const spinCodes = els.filter((e) => e.element?.type === 'spin').map((e) => e.element!.code)
  if (spinCodes.length === sp.count) ok(`${spinCodes.length} spins (need ${sp.count}).`)
  else err(`${spinCodes.length} spins; profile requires ${sp.count}.`)

  const abbrevs = spinCodes.map(abbrev)
  if (new Set(abbrevs).size === abbrevs.length) ok(`Spins are distinct types (${JSON.stringify(abbrevs)}).`)
  else err(`Spins not all distinct: ${JSON.stringify(abbrevs)}.`)

  if (spinCodes.some((c) => c.startsWith('F'))) ok('Flying spin present.')
  else err('Flying spin required but missing.')

  if (spinCodes.some((c) => c.includes('Co'))) ok('Combination spin present.')
  else err('Combination spin required but missing.')

  const steps = els.filter((e) => e.element?.type === 'step_sequence').map((e) => e.element!.code)
  if (steps.length) ok(`Step sequence present (${JSON.stringify(steps)}).`)
  else err('Step sequence missing.')

  if (profile.notPermitted?.choreoSequence) {
    const cq = els.filter((e) => e.element?.type === 'choreo_sequence')
    if (cq.length) err(`Choreographic sequence present — NOT permitted in SP.`)
    else ok('No choreographic sequence (correct for SP).')
  }

  return findings
}

export function isCompliant(findings: Finding[]): boolean {
  return !findings.some((f) => f.status === 'FAIL')
}
