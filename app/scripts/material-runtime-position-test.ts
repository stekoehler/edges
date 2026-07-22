/** Position-axis showcase presets emit header glint alpha. */

import { SHOWCASE_THEME_PRESETS } from '../src/lib/theme/showcasePresets'
import { materialForPreset } from '../src/lib/theme/themePresets'
import { headerGlintActive } from '../src/lib/studio/headerGlintPaint'
import defaultInput from '../src/lib/theme/anchors.default.json'
import { buildTheme } from '../src/lib/theme/buildTheme'
import type { ThemeInput } from '../src/lib/theme/types'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const input = defaultInput as ThemeInput

for (const id of ['prism', 'quicksilver'] as const) {
  const preset = SHOWCASE_THEME_PRESETS.find((p) => p.id === id)!
  const material = materialForPreset(preset, 'dark')
  assert(headerGlintActive(material), `${id} header glint active`)
  const out = buildTheme({
    ...input,
    anchors: preset.darkAnchors!,
    material,
    mode: 'dark',
  })
  assert(out.cssVars['--material-header-glint-alpha'] !== '0', `${id} glint alpha token`)
}

console.log('[SUCCESS]: material-runtime-position-test passed')
