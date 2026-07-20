import {
  expressionTokenGroups,
  resolveExpressionsCatalogue,
  tokensByFamily,
} from '../src/lib/data/expressions'

const cat = resolveExpressionsCatalogue()
let failed = 0

for (const family of ['skating_choreo', 'theatrical_intent', 'body_pose'] as const) {
  const groups = expressionTokenGroups(tokensByFamily(cat, family))
  const ids = groups.map((g) => g.id)
  const unique = new Set(ids)
  if (unique.size !== ids.length) {
    console.error(`[FAIL] duplicate group ids in ${family}:`, ids)
    failed++
  }
  const dupLabels = groups
    .map((g) => g.label)
    .filter((l, i, arr) => arr.indexOf(l) !== i)
  if (dupLabels.length) {
    console.log(`[INFO] ${family} shares display labels:`, [...new Set(dupLabels)])
  }
}

if (failed) process.exit(1)
console.log('[SUCCESS] expression-groups-test passed')
