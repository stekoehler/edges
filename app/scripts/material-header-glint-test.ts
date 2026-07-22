/** Pointer sheen — linear sweep + prism hue shuffle. */

import { derivePointerSheen } from '../src/lib/theme/gradientStrategies'
import { SHOWCASE_THEME_PRESETS } from '../src/lib/theme/showcasePresets'
import { materialForPreset } from '../src/lib/theme/themePresets'
import {
  paintPointerSheenBackground,
  pointerSheenActive,
} from '../src/lib/studio/headerGlintPaint'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const prism = SHOWCASE_THEME_PRESETS.find((p) => p.id === 'prism')!
const qs = SHOWCASE_THEME_PRESETS.find((p) => p.id === 'quicksilver')!

const prismMat = materialForPreset(prism, 'light')
const qsMat = materialForPreset(qs, 'dark')

assert(pointerSheenActive(prismMat), 'prism position sheen active')
assert(pointerSheenActive(qsMat), 'quicksilver position sheen active')

const left = paintPointerSheenBackground(
  { material: qsMat, mode: 'dark', anchors: prism.anchors },
  { left: 0, width: 400 },
  'paneHeader',
  40,
)
const right = paintPointerSheenBackground(
  { material: qsMat, mode: 'dark', anchors: prism.anchors },
  { left: 0, width: 400 },
  'paneHeader',
  360,
)
assert(left != null && right != null, 'quicksilver sheen backgrounds')
assert(left.includes('linear-gradient'), 'quicksilver uses linear sweep')
assert(left !== right, 'quicksilver sweep shifts with client x')

const prismLeft = derivePointerSheen(
  prismMat,
  'paneHeader',
  { mode: 'light', accentRgb: '118, 159, 205' },
  0.1,
  prismMat.pointer.influence,
)
const prismRight = derivePointerSheen(
  prismMat,
  'paneHeader',
  { mode: 'light', accentRgb: '118, 159, 205' },
  0.9,
  prismMat.pointer.influence,
)
assert(prismLeft !== prismRight, 'prism spectral sweep shifts with pointer')
assert(/hsla\(\d/.test(prismLeft), 'prism uses spectral hsla stops')

const paneBody = paintPointerSheenBackground(
  { material: qsMat, mode: 'dark', anchors: prism.anchors },
  { left: 0, width: 600 },
  'pane',
  300,
)
assert(paneBody != null && paneBody.includes('linear-gradient'), 'pane body subtle sheen')

console.log('[SUCCESS]: material-header-glint-test passed')
