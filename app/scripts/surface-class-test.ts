/** Every glass/backdrop consumer maps to a known MaterialClass. */

import {
  GLASS_BACKDROP_CLASS_MAP,
  GLASS_BACKDROP_SELECTORS,
  SURFACE_REGISTRY,
} from '../src/lib/theme/materialSurfaces'
import { ALL_MATERIAL_CLASSES } from '../src/lib/theme/material'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

for (const selector of GLASS_BACKDROP_SELECTORS) {
  const cls = GLASS_BACKDROP_CLASS_MAP[selector]
  assert(cls != null, `missing class for ${selector}`)
  assert(ALL_MATERIAL_CLASSES.includes(cls), `${selector} → invalid class ${cls}`)
}

for (const surface of SURFACE_REGISTRY) {
  if (surface.programSacred) continue
  assert(surface.shellClass.length > 0, `${surface.id} needs shellClass`)
}

console.log('[SUCCESS]: surface-class-test passed')
