/**
 * The 2026-27 short programs use `requiredAxel.soloCodes` instead: Rule 611 a) makes the Axel its
 * own element, so there it must stand alone (compliance-isu-rules-test.ts).
 *
 * Required-axel-by-exact-code check (`requiredAxel.code`, 2025-26 profile) must find
 * the axel as a combo leg, not just as a solo pass — same reasoning already applied to the
 * sibling `requiredAxel.axelType` branch (jump legs, not raw pass codes, because a combo code
 * like "2A+2T" doesn't itself end in "A" even though its first leg is an Axel).
 * Run: npx vite-node scripts/compliance-required-axel-code-test.ts
 */
import { loadRequirementsProfile } from '../src/lib/data/registry'
import { checkCompliance } from '../src/lib/engine/compliance'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

const PROFILE_ID = 'isu.singles.2025-26.junior.ladies.sp'
const profile = loadRequirementsProfile(PROFILE_ID)
assert(profile != null, `load ${PROFILE_ID}`)

function el(
  id: string,
  code: string,
  type: ProgramEvent['element'] extends infer E ? (E extends { type?: infer T } ? T : never) : never,
  start: number,
): ProgramEvent {
  return { id, kind: 'element', time: { startSec: start, endSec: start + 3 }, element: { code, type } }
}

function docWithJumps(j1: string, j2: string, j3: string, j3Type: 'jump' | 'jump_combo'): ProgramDocument {
  return {
    formatVersion: '0.4',
    segment: 'short',
    music: { durationSec: 160 },
    ruleset: { id: PROFILE_ID, mode: 'manual' },
    events: [el('j1', j1, 'jump', 10), el('j2', j2, 'jump', 20), el('j3', j3, j3Type, 30)],
  }
}

// Required axel (2A) present as its own solo pass — the already-working case.
const soloAxel = docWithJumps('2A', '2Lz', '2Lo+2T', 'jump_combo')
const soloAxelFindings = checkCompliance(soloAxel, profile)
assert(
  soloAxelFindings.some((f) => f.status === 'PASS' && f.message.includes('Required 2A present')),
  'solo 2A satisfies the required-axel-by-code check',
)

// Required axel embedded as the combo's own first leg — no separate solo 2A pass at all.
const embeddedAxel = docWithJumps('3Lz', '2Lo', '2A+2T', 'jump_combo')
const embeddedFindings = checkCompliance(embeddedAxel, profile)
assert(
  embeddedFindings.some((f) => f.status === 'PASS' && f.message.includes('Required 2A present')),
  'combo-embedded 2A also satisfies the required-axel-by-code check',
)
assert(
  !embeddedFindings.some((f) => f.status === 'FAIL' && f.message.includes('Required 2A missing')),
  'combo-embedded 2A must not be reported as missing',
)

// Genuinely missing: no 2A anywhere, solo or embedded.
const noAxel = docWithJumps('3Lz', '2Lo', '2F+2T', 'jump_combo')
assert(
  checkCompliance(noAxel, profile).some(
    (f) => f.status === 'FAIL' && f.message.includes('Required 2A missing'),
  ),
  'a program with no 2A anywhere still correctly fails',
)

if (failed > 0) {
  console.error(`[ERROR]: ${failed} required-axel-code test(s) failed`)
  process.exit(1)
}
console.log('[OK]: required-axel-code tests passed')
