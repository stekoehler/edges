/**
 * Document mutation spine — updateProgram + undo round-trip.
 * Run: npx vite-node scripts/document-spine-test.ts
 */

import { get } from 'svelte/store'
import {
  canUndo,
  program,
  setPackage,
  undo,
  updateProgram,
} from '../src/lib/store'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { repairPathLegs } from '../src/lib/studio/pathDraw'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  const pkg = await workspaceLoadedPackage(createBlankProgram({ title: 'Spine test' }))
  setPackage(pkg, { checkpointLabel: false })

  updateProgram((doc) => ({
    ...doc,
    events: repairPathLegs([
      ...doc.events,
      {
        id: 'e1',
        kind: 'element',
        label: '2A',
        time: { startSec: 10, durationSec: 1.6 },
        entry: { pos: { x: 0, y: 0 } },
        exit: { pos: { x: 2, y: 1 } },
        element: { code: '2A', type: 'jump' },
      },
    ]),
  }))

  const after = get(program)!
  check('updateProgram adds event', after.events.some((e) => e.id === 'e1'))

  const titleBefore = after.meta?.title
  updateProgram((doc) => ({
    ...doc,
    meta: { ...doc.meta, title: 'Mutated title' },
  }))
  check('undo available after mutation', get(canUndo))

  undo()
  const restored = get(program)!
  check('undo restores prior document snapshot', restored.meta?.title === titleBefore)
  check('undo preserves events from prior snapshot', restored.events.some((e) => e.id === 'e1'))

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: document-spine-test passed')
}

void main()
