/**
 * The bundled singles profiles against the ISU rule text, program by program. The same table is
 * run by scripts/compliance_isu_rules_test.py, so the two engines cannot drift apart on it.
 * Run: npx vite-node scripts/compliance-isu-rules-test.ts
 */
import table from '../../data/fixtures/compliance-rules.singles.2026-27.json'
import { listRequirementsProfiles, loadRequirementsProfile } from '../src/lib/data/registry'
import { checkCompliance } from '../src/lib/engine/compliance'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

interface RuleCase {
  name: string
  profile: string
  durationSec: number
  elements: string[]
  fail: string[]
  warn?: string[]
  neverPass?: string[]
}

let failed = 0
const problem = (msg: string) => {
  console.error(`[FAIL] ${msg}`)
  failed++
}

function elementType(code: string): NonNullable<ProgramEvent['element']>['type'] {
  if (code.endsWith('+SEQ')) return 'jump_sequence'
  if (code.includes('+')) return 'jump_combo'
  if (code.startsWith('StSq')) return 'step_sequence'
  if (code.startsWith('ChSq')) return 'choreo_sequence'
  return code.includes('Sp') ? 'spin' : 'jump'
}

for (const c of table.cases as RuleCase[]) {
  const id = `isu.singles.2026-27.${c.profile}`
  const profile = loadRequirementsProfile(id)
  if (!profile) {
    problem(`${c.name}: no profile ${id}`)
    continue
  }
  const doc: ProgramDocument = {
    formatVersion: '0.4',
    segment: c.profile.endsWith('.sp') ? 'short' : 'free',
    music: { durationSec: c.durationSec },
    ruleset: { id, mode: 'manual' },
    events: c.elements.map((code, i) => ({
      id: `e${i}`,
      kind: 'element',
      time: { startSec: 5 + i * 12, durationSec: 3 },
      element: { code, type: elementType(code) },
    })),
  }
  const findings = checkCompliance(doc, profile)
  const messages = (status: string) => findings.filter((f) => f.status === status).map((f) => f.message)
  const fails = messages('FAIL')
  for (const want of c.fail) {
    if (!fails.some((m) => m.includes(want))) problem(`${c.name}: expected FAIL "${want}", got ${JSON.stringify(fails)}`)
  }
  const surprise = fails.filter((m) => !c.fail.some((want) => m.includes(want)))
  if (surprise.length) problem(`${c.name}: unexpected FAIL ${JSON.stringify(surprise)}`)
  for (const want of c.warn ?? []) {
    if (!messages('WARN').some((m) => m.includes(want))) problem(`${c.name}: expected WARN "${want}"`)
  }
  for (const never of c.neverPass ?? []) {
    const passes = messages('PASS').filter((m) => m.includes(never))
    if (passes.length) problem(`${c.name}: contradictory PASS ${JSON.stringify(passes)}`)
  }
}

// A spin requirement the checker cannot evaluate is skipped, so the coach sees no warning at all.
for (const profile of listRequirementsProfiles()) {
  for (const req of profile.spins?.requirements ?? []) {
    if (!req.match) problem(`${profile.profileId}: spin requirement "${req.id}" has no matcher and is never checked`)
  }
}

if (failed > 0) {
  console.error(`[ERROR]: ${failed} ISU rule check(s) failed`)
  process.exit(1)
}
console.log(`[OK]: ${table.cases.length} programs judged as the ISU rules judge them`)
