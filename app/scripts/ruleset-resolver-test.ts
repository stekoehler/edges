/**
 * Ruleset resolver — auto-match + manual profile pick.
 * Run: npx vite-node scripts/ruleset-resolver-test.ts
 */
import { createBlankProgram } from '../src/lib/package/programFactory'
import {
  deriveRulesetProfile,
  readProgramContext,
  syncDocumentRuleset,
  applyProgramContextPatch,
} from '../src/lib/studio/rulesetResolver'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

const sp = createBlankProgram({
  category: 'junior',
  gender: 'ladies',
  segment: 'short',
  season: '2025-26',
  syncDuration: false,
})

assert(sp.segment === 'short', 'blank program segment short')
assert(sp.competition?.category === 'junior', 'competition category')
assert(sp.ruleset?.mode === 'auto', 'auto ruleset mode')
assert(
  sp.ruleset?.id === 'isu.singles.2025-26.junior.ladies.sp',
  `derived SP profile id, got ${sp.ruleset?.id}`,
)

const derived = deriveRulesetProfile(readProgramContext(sp))
assert(derived?.id === 'isu.singles.2025-26.junior.ladies.sp', 'deriveRulesetProfile matches')

const fsAttempt = applyProgramContextPatch(sp, {
  segment: 'free',
  category: 'junior',
  gender: 'ladies',
  syncDuration: false,
})
const syncedFs = syncDocumentRuleset(fsAttempt)
assert(syncedFs.ruleset?.id == null, 'no FS profile — auto mode clears unresolved id')

const manual = applyProgramContextPatch(sp, {
  rulesetMode: 'manual',
  rulesetId: 'isu.singles.2025-26.junior.ladies.sp',
  syncDuration: false,
})
assert(manual.ruleset?.mode === 'manual', 'manual mode preserved')
assert(manual.ruleset?.id === 'isu.singles.2025-26.junior.ladies.sp', 'manual id preserved')

const pairs = applyProgramContextPatch(sp, { discipline: 'pairs', syncDuration: false })
assert(pairs.competition?.gender === 'pairs', 'discipline change sets gender')

if (failed > 0) process.exit(1)
process.stdout.write(JSON.stringify({ ok: true }) + '\n')
