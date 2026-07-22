/**
 * Annotation store — add / update / delete on program document.
 * Run: npx vite-node scripts/annotation-store-test.ts
 */

import { get } from 'svelte/store'
import { setPackage } from '../src/lib/document/core'
import {
  addAnnotation,
  deleteAnnotation,
  updateAnnotation,
} from '../src/lib/document/domains/annotationStore'
import { selectedAnnotationId } from '../src/lib/document/domains/selectionStore'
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
  setPackage(
    await workspaceLoadedPackage(createBlankProgram({ title: 'Annotation test', durationSec: 180 })),
    { checkpointLabel: false },
  )

  const id = addAnnotation({ atSec: 12, body: 'Coach note' })
  check('annotation added', (get(program)?.annotations?.length ?? 0) === 1)
  check('annotation selected', get(selectedAnnotationId) === id)

  updateAnnotation(id, { body: 'Updated note', durationSec: 2 })
  const ann = get(program)?.annotations?.[0]
  check('annotation body updated', ann?.body === 'Updated note')
  check('annotation duration set', ann?.anchor.durationSec === 2)

  deleteAnnotation(id)
  check('annotation removed', (get(program)?.annotations?.length ?? 0) === 0)
  check('selection cleared', get(selectedAnnotationId) === null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: annotation-store-test passed')
}

void main()
