/**
 * FS jump layout + Euler compliance.
 * Run: npx vite-node scripts/compliance-jump-layout-test.ts
 */
import { loadRequirementsProfile } from '../src/lib/data/registry'
import { checkCompliance, isCompliant } from '../src/lib/engine/compliance'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

const PROFILE_ID = 'isu.singles.2026-27.basic-novice.ladies.fs'
const profile = loadRequirementsProfile(PROFILE_ID)
assert(profile != null, `load ${PROFILE_ID}`)

function el(
  id: string,
  code: string,
  type: ProgramEvent['element'] extends infer E ? (E extends { type?: infer T } ? T : never) : never,
  start: number,
): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec: start, durationSec: 3 },
    element: { code, type },
  }
}

function fsDoc(
  solos: string[],
  combos: { code: string; type?: 'jump_combo' | 'jump_sequence' }[],
): ProgramDocument {
  const events: ProgramEvent[] = []
  let t = 10
  for (const s of solos) {
    events.push(el(`j${t}`, s, 'jump', t))
    t += 10
  }
  for (const c of combos) {
    events.push(el(`c${t}`, c.code, c.type ?? 'jump_combo', t))
    t += 10
  }
  events.push(el('s1', 'CCoSp2', 'spin', t))
  events.push(el('s2', 'SSp2', 'spin', t + 10))
  events.push(el('sq', 'StSq1', 'step_sequence', t + 20))
  return {
    formatVersion: '0.4',
    segment: 'free',
    music: { durationSec: 150 },
    ruleset: { id: PROFILE_ID, mode: 'manual' },
    events,
  }
}

const twoCombos = fsDoc(['2A', '2Lz', '2F'], [
  { code: '2Lo+2T' },
  { code: '2S+2T' },
])
assert(isCompliant(checkCompliance(twoCombos, profile)), 'two combos layout passes')

const comboSeq = fsDoc(['2A', '2Lz', '2F'], [
  { code: '2Lo+2T' },
  { code: '2S+2A+SEQ', type: 'jump_sequence' },
])
assert(isCompliant(checkCompliance(comboSeq, profile)), 'combo + sequence layout passes')

// Comm 2770 §2.1 a): "There may be up to two (2) jump combinations" — one is allowed.
const oneCombo = fsDoc(['2A', '2Lz', '2F', '2Lo'], [{ code: '2Lo+2T' }])
assert(isCompliant(checkCompliance(oneCombo, profile)), 'a single combo without a sequence passes')

const threeCombos = fsDoc(['2A', '2Lz'], [{ code: '2Lo+2T' }, { code: '2S+1T' }, { code: '2F+1Lo' }])
assert(
  checkCompliance(threeCombos, profile).some(
    (f) => f.status === 'FAIL' && f.message.includes('Jump layout'),
  ),
  'three combos fail layout',
)

const tripleFail = fsDoc(['2A', '2Lz', '2F'], [
  { code: '3Lz+2T' },
  { code: '2S+2T' },
])
assert(
  checkCompliance(tripleFail, profile).some((f) => f.status === 'FAIL' && f.message.includes('Triple')),
  'triple fails basic repeat caps',
)

if (failed > 0) {
  console.error(`[ERROR]: ${failed} jump layout test(s) failed`)
  process.exit(1)
}
console.log('[OK]: jump layout tests passed')
