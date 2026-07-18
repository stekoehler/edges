/**
 * Expressions catalogue invariants.
 * Run: npx vite-node scripts/expressions-catalogue-test.ts
 */
import {
  indexExpressions,
  placementModeForFamily,
  resolveExpressionsCatalogue,
  tokensByFamily,
} from '../src/lib/data/expressions'

const cat = resolveExpressionsCatalogue()
const byId = indexExpressions(cat)

let failed = 0

if (cat.catalogueId !== 'chorecode.expressions.core.v1') {
  console.error(`[FAIL] unexpected catalogueId: ${cat.catalogueId}`)
  failed++
}

const ids = new Set<string>()
for (const token of cat.tokens) {
  if (ids.has(token.id)) {
    console.error(`[FAIL] duplicate id: ${token.id}`)
    failed++
  }
  ids.add(token.id)
  const mode = placementModeForFamily(token.family)
  if (token.family === 'skating_choreo' && mode !== 'choreo') failed++
  if (token.family === 'body_pose' && mode !== 'pose') failed++
  if (token.family === 'theatrical_intent' && mode !== 'theatrical') failed++
}

const moves = tokensByFamily(cat, 'skating_choreo')
const poses = tokensByFamily(cat, 'body_pose')
const beats = tokensByFamily(cat, 'theatrical_intent')

if (moves.length < 30) {
  console.error(`[FAIL] expected >= 30 skating_choreo tokens, got ${moves.length}`)
  failed++
}
if (poses.length < 8) {
  console.error(`[FAIL] expected >= 8 body_pose tokens, got ${poses.length}`)
  failed++
}
if (beats.length < 10) {
  console.error(`[FAIL] expected >= 10 theatrical_intent tokens, got ${beats.length}`)
  failed++
}

const mustHave = ['choreo.fan_kick', 'choreo.lunge', 'choreo.hydroblade', 'pause.suspend', 'pose.cambre_deep']
for (const id of mustHave) {
  if (!byId.has(id)) {
    console.error(`[FAIL] missing seed token: ${id}`)
    failed++
  }
}

if (failed) {
  console.error(`[ERROR] ${failed} expressions catalogue check(s) failed`)
  process.exit(1)
}
console.log(
  `[SUCCESS] expressions-catalogue-test passed (${cat.tokens.length} tokens: ${moves.length} moves, ${poses.length} poses, ${beats.length} beats)`,
)
