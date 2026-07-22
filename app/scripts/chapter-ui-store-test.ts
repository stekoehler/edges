/**
 * Chapter UI store — add/delete + active filter.
 * Run: npx vite-node scripts/chapter-ui-store-test.ts
 */

import { get } from 'svelte/store'
import { setPackage } from '../src/lib/document/core'
import {
  activeChapterId,
  addChapter,
  deleteChapter,
} from '../src/lib/document/domains/chapterUiStore'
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
    await workspaceLoadedPackage(
      createBlankProgram({ title: 'Chapter test', durationSec: 180 }),
    ),
    { checkpointLabel: false },
  )

  addChapter({ label: 'Intro', startSec: 0, endSec: 30 })
  const doc = get(program)
  const chapter = doc?.chapters?.[0]
  check('chapter added', doc?.chapters?.length === 1)
  check('chapter label', chapter?.label === 'Intro')
  check('active chapter set', chapter != null && get(activeChapterId) === chapter.id)

  if (chapter) deleteChapter(chapter.id)
  check('chapter removed', (get(program)?.chapters ?? []).length === 0)
  check('active chapter cleared', get(activeChapterId) === null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: chapter-ui-store-test passed')
}

void main()
