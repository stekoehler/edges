/**
 * setPackage — loads document, resets undo history, clears UI coupling flags.
 * Run: npx vite-node scripts/document-set-package-test.ts
 */

import assert from 'node:assert/strict'
import { get } from 'svelte/store'
import {
  canRedo,
  canUndo,
  program,
  selectedId,
  setPackage,
  updateProgram,
} from '../src/lib/store'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { workspaceLoadedPackage } from '../src/lib/package/edges'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  const pkgA = await workspaceLoadedPackage(createBlankProgram({ title: 'Package A' }))
  setPackage(pkgA, { checkpointLabel: false })

  updateProgram((doc) => ({
    ...doc,
    meta: { ...doc.meta, title: 'Edited A' },
  }))
  selectedId.set('e1')
  check('undo stack primed', get(canUndo))

  const pkgB = await workspaceLoadedPackage(createBlankProgram({ title: 'Package B' }))
  setPackage(pkgB, { checkpointLabel: false })

  check('program replaced', get(program)?.meta?.title === 'Package B')
  check('undo cleared on setPackage', !get(canUndo))
  check('redo cleared on setPackage', !get(canRedo))
  check('selection cleared on setPackage', get(selectedId) === null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: document-set-package-test passed')
}

void main()
