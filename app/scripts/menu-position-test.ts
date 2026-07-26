/** Unit checks for context menu viewport fitting + floating rail gutter. */

;(globalThis as typeof globalThis & { window: Window }).window = {
  innerWidth: 1200,
  innerHeight: 800,
} as Window

import { defaultDockLayout } from '../src/lib/studio/dockLayout'
import {
  contextMenuMinLeftPx,
  floatRailGutterMinLeftPx,
  FLOAT_RAIL_GUTTER_GAP,
  FLOAT_RAIL_ICON_SIZE,
  FLOAT_RAIL_X,
} from '../src/lib/studio/floatPaneRail'
import { fitMenuInViewport } from '../src/lib/studio/menuPosition'
import type { StudioLayoutSnapshot } from '../src/lib/studio/studioLayoutContext'
import { loadPaneLayout } from '../src/lib/studio/layout'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const menuEl = {
  offsetWidth: 200,
  offsetHeight: 120,
} as HTMLElement

const studioLeft = 48
const gutter = floatRailGutterMinLeftPx(studioLeft)
assert(
  gutter === studioLeft + FLOAT_RAIL_X + FLOAT_RAIL_ICON_SIZE + FLOAT_RAIL_GUTTER_GAP,
  'gutter width',
)

const floatingNoRail: StudioLayoutSnapshot = {
  paneLayoutMode: 'floating',
  studioW: 1200,
  studioH: 800,
  studioLeft,
  studioTop: 64,
  dockState: defaultDockLayout(),
  panes: loadPaneLayout(1200, 800),
}
assert(contextMenuMinLeftPx(floatingNoRail) === undefined, 'no gutter when all expanded')

const floatingRail: StudioLayoutSnapshot = {
  ...floatingNoRail,
  dockState: {
    ...defaultDockLayout(),
    minimized: { athlete: false, builder: true, timeline: false, protocol: false },
  },
}
assert(contextMenuMinLeftPx(floatingRail) === gutter, 'gutter when pane minimized')

const dockedRail: StudioLayoutSnapshot = {
  ...floatingRail,
  paneLayoutMode: 'docked',
}
assert(contextMenuMinLeftPx(dockedRail) === undefined, 'no gutter in docked mode')

const nearLeft = fitMenuInViewport(10, 100, menuEl, { minLeftPx: gutter })
assert(nearLeft.left === gutter, 'menu bumps right of rail')

const farRight = fitMenuInViewport(500, 100, menuEl, { minLeftPx: gutter })
assert(farRight.left === 500, 'cursor past gutter unchanged')

console.log('menu-position-test: ok')
