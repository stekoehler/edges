/**
 * pendingCategorySync must be scoped to the document it was computed for — confirming a
 * category/ruleset sync must never land on whatever program happens to be open when the
 * coach clicks through a stale confirm dialog. Same leak class as discardProgramRecovery
 * (progress.md, 2026-08-03): an action parked against one document, applied against another.
 *
 * Run: npx vite-node scripts/pending-category-sync-scope-test.ts
 */

import { get } from 'svelte/store'
import { setPackage, updateProgram } from '../src/lib/document/core'
import { confirmPendingCategorySync, pendingCategorySync } from '../src/lib/document/domains/athleteStore'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { program } from '../src/lib/store'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  // Program A: a resolved profile, matching the state that produces a pending sync in real use.
  setPackage(
    await workspaceLoadedPackage(createBlankProgram({ title: 'Program A', durationSec: 180 })),
    { checkpointLabel: false },
  )
  updateProgram((doc) => ({
    ...doc,
    competition: { ...doc.competition, category: 'junior' },
    segment: 'free',
    ruleset: { id: 'ruleset-a', sovTableId: 'isu.comm2701.sov.2025-26' },
  }))
  const docIdA = get(program)?.documentId
  check('program A has a documentId', typeof docIdA === 'string')

  pendingCategorySync.set({
    documentId: docIdA,
    category: 'senior',
    segment: 'free',
    resolvedId: 'ruleset-a-senior',
    previousRulesetId: 'ruleset-a',
    athleteLabel: 'Test athlete',
  })
  check('pending sync recorded for program A', get(pendingCategorySync)?.documentId === docIdA)

  // Coach switches to a different, unrelated program before confirming — the package-load
  // effect should dismiss the now-stale dialog outright.
  setPackage(
    await workspaceLoadedPackage(createBlankProgram({ title: 'Program B', durationSec: 180 })),
    { checkpointLabel: false },
  )
  updateProgram((doc) => ({
    ...doc,
    competition: { ...doc.competition, category: 'novice' },
    segment: 'short',
    ruleset: { id: 'ruleset-b', sovTableId: 'isu.comm2701.sov.2025-26' },
  }))
  const docIdB = get(program)?.documentId
  check('program B has a different documentId', typeof docIdB === 'string' && docIdB !== docIdA)
  check('switching documents auto-dismisses the stale pending sync', get(pendingCategorySync) === null)

  // Defense in depth: even if a stale pending sync somehow still names a foreign document,
  // confirming it must never mutate whatever program is actually open now.
  pendingCategorySync.set({
    documentId: docIdA,
    category: 'senior',
    segment: 'free',
    resolvedId: 'ruleset-a-senior',
    previousRulesetId: 'ruleset-a',
    athleteLabel: 'Test athlete',
  })
  confirmPendingCategorySync()

  const b = get(program)
  check("program B's category untouched by A's stale pending sync", b?.competition?.category === 'novice')
  check("program B's segment untouched", b?.segment === 'short')
  check("program B's ruleset untouched", b?.ruleset?.id === 'ruleset-b')
  check('pending sync cleared after confirm attempt', get(pendingCategorySync) === null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: pending-category-sync-scope-test passed')
}

void main()
