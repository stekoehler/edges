/**
 * Custom-profile authoring layer — jump-grid rule preservation, rotation cap combo blind
 * spot, and element.type require/forbid inversion. Three bugs found in the same audit pass:
 * (1) editing the jump mandatory/block grid used a scope-prefix match that also swept up
 *     unrelated jump.axel/jump.rotation rules and silently dropped them;
 * (2) jump.rotation's "max N per leg" check filtered to solo jump elements only, missing a
 *     combo/sequence-embedded jump over the cap;
 * (3) element.type's "require" effect was accepted by the rule-builder UI but the evaluator
 *     (and its summary text) always applied forbid semantics regardless of the chosen effect.
 * Run: npx vite-node scripts/custom-profile-editor-jump-grid-test.ts
 */
import { evaluateCustomProfile } from '../src/lib/engine/customProfile/evaluate'
import {
  isJumpRule,
  toggleJumpMandatoryCode,
} from '../src/lib/compliance/customProfileEditor'
import { ruleSummary } from '../src/lib/compliance/ruleTemplates'
import type { ComplianceOverlay, CustomProfileRule, ProgramDocument, ProgramEvent } from '../src/lib/types'

let failed = 0
function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function el(id: string, code: string, type: ProgramEvent['element'] extends infer E ? (E extends { type?: infer T } ? T : never) : never, start: number): ProgramEvent {
  return { id, kind: 'element', time: { startSec: start, endSec: start + 3 }, element: { code, type } }
}

// --- (1) isJumpRule must not sweep up jump.axel / jump.rotation on a grid edit ---
const rotationRule: CustomProfileRule = {
  id: 'my-rotation-cap',
  effect: 'max',
  scope: 'jump.rotation',
  value: 3,
  message: 'No quads',
}
const axelRule: CustomProfileRule = {
  id: 'my-axel-req',
  effect: 'require',
  scope: 'jump.axel',
  target: { axelCode: '2A' },
}
check('isJumpRule does not match jump.rotation', !isJumpRule(rotationRule))
check('isJumpRule does not match jump.axel', !isJumpRule(axelRule))

const afterGridEdit = toggleJumpMandatoryCode([rotationRule, axelRule], '3Lz')
check(
  'toggling the mandatory-jump grid preserves the unrelated jump.rotation rule',
  afterGridEdit.some((r) => r.id === 'my-rotation-cap'),
)
check(
  'toggling the mandatory-jump grid preserves the unrelated jump.axel rule',
  afterGridEdit.some((r) => r.id === 'my-axel-req'),
)
check(
  'toggling the mandatory-jump grid still adds the mandatory-code rule',
  afterGridEdit.some((r) => r.target?.codes?.includes('3Lz')),
)

// --- (2) jump.rotation must catch a combo-embedded quad, not just a solo one ---
const quadSoloDoc: ProgramDocument = {
  formatVersion: '0.4',
  segment: 'free',
  music: { durationSec: 180 },
  events: [el('j1', '4T', 'jump', 10)],
}
const quadComboDoc: ProgramDocument = {
  formatVersion: '0.4',
  segment: 'free',
  music: { durationSec: 180 },
  events: [el('j1', '3Lz+4T', 'jump_combo', 10)],
}
const overlay: ComplianceOverlay = {
  id: 'no-quads',
  label: 'No quads',
  schemaVersion: 2,
  rules: [rotationRule],
}
check(
  'solo quad still fails jump.rotation max 3',
  evaluateCustomProfile(quadSoloDoc, overlay).some((f) => f.status === 'FAIL'),
)
check(
  'combo-embedded quad also fails jump.rotation max 3',
  evaluateCustomProfile(quadComboDoc, overlay).some((f) => f.status === 'FAIL'),
)

// --- (3) element.type require must mean "must be present", not "forbidden" ---
const requireStepSeq: CustomProfileRule = {
  id: 'require-stsq',
  effect: 'require',
  scope: 'element.type',
  target: { types: ['step_sequence'] },
}
const withStepSeq: ProgramDocument = {
  formatVersion: '0.4',
  segment: 'free',
  music: { durationSec: 180 },
  events: [el('sq1', 'StSq1', 'step_sequence', 10)],
}
const withoutStepSeq: ProgramDocument = {
  formatVersion: '0.4',
  segment: 'free',
  music: { durationSec: 180 },
  events: [],
}
const requireOverlay: ComplianceOverlay = {
  id: 'require-stsq-overlay',
  label: 'Require StSq',
  schemaVersion: 2,
  rules: [requireStepSeq],
}
check(
  'element.type require PASSES when the required type is present',
  evaluateCustomProfile(withStepSeq, requireOverlay).every((f) => f.status !== 'FAIL'),
)
check(
  'element.type require FAILS when the required type is missing',
  evaluateCustomProfile(withoutStepSeq, requireOverlay).some((f) => f.status === 'FAIL'),
)
check(
  'ruleSummary describes a require rule as requiring, not banning',
  ruleSummary(requireStepSeq).startsWith('Require types'),
)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: custom-profile-editor-jump-grid-test passed')
