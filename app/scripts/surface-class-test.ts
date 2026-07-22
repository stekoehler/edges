/** Every glass/backdrop consumer maps to a known MaterialClass. */

import {
  GLASS_BACKDROP_CLASS_MAP,
  GLASS_BACKDROP_SELECTORS,
  SURFACE_CLASS_BINDINGS,
} from '../src/lib/theme/surfaceClasses'
import { ALL_MATERIAL_CLASSES } from '../src/lib/theme/material'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

for (const selector of GLASS_BACKDROP_SELECTORS) {
  const cls = GLASS_BACKDROP_CLASS_MAP[selector]
  assert(cls != null, `missing class for ${selector}`)
  assert(ALL_MATERIAL_CLASSES.includes(cls), `${selector} → invalid class ${cls}`)
}

for (const cls of Object.values(SURFACE_CLASS_BINDINGS)) {
  assert(ALL_MATERIAL_CLASSES.includes(cls), `binding class invalid: ${cls}`)
}

console.log('[SUCCESS]: surface-class-test passed')
