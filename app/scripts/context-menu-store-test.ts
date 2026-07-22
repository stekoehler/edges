/**
 * Context menu store — open/close + paste anchor wiring.
 * Run: npx vite-node scripts/context-menu-store-test.ts
 */

import { get } from 'svelte/store'
import { pasteRinkAnchor } from '../src/lib/document/domains/clipboardStore'
import {
  annotationMenu,
  chapterMenu,
  closeContextMenus,
  openElementMenu,
  rinkMenu,
} from '../src/lib/document/domains/contextMenuStore'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function main() {
  closeContextMenus()
  openElementMenu({
    clientX: 10,
    clientY: 20,
    rinkPos: { x: 1.5, y: -2 },
    targetEventId: 'e1',
    pathLegLabel: 'leg A',
  })

  const menu = get(rinkMenu)
  check('rink menu open', menu?.clientX === 10)
  check('path leg label preserved', menu?.pathLegLabel === 'leg A')
  check('paste anchor set', get(pasteRinkAnchor).x === 1.5)
  check('chapter menu closed', get(chapterMenu) === null)
  check('annotation menu closed', get(annotationMenu) === null)

  closeContextMenus()
  check('menus closed', get(rinkMenu) === null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: context-menu-store-test passed')
}

main()
