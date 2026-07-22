/** Material preset snapshot — liquidMetal cssVar keys hash. */

import { createHash } from 'node:crypto'
import defaultInput from '../src/lib/theme/anchors.default.json'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { materialPresetById } from '../src/lib/theme/materialPresets'
import type { ThemeInput } from '../src/lib/theme/types'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const input = defaultInput as ThemeInput
const liquid = materialPresetById('liquidMetal')
assert(liquid != null, 'liquidMetal preset exists')

const output = buildTheme({
  ...input,
  material: liquid.material,
  chromaDerive: { iceDepth: 0.8 },
  mode: 'light',
})

const keys = Object.keys(output.cssVars)
  .filter((k) => k.startsWith('--material-') || k.startsWith('--glass-'))
  .sort()
const payload = keys.map((k) => `${k}=${output.cssVars[k]}`).join('\n')
const hash = createHash('sha256').update(payload).digest('hex')

assert(hash.length === 64, 'hash length')
assert(output.cssVars['--material-grain-opacity'] === '0.108', 'liquid metal grain opacity')
assert(output.cssVars['--material-pane-gradient'] !== 'none', 'liquid metal pane gradient emitted')

const defaultOut = buildTheme({ ...input, mode: 'light', derive: { iceDepth: 0.8, veilStrength: 0.12, elevationStyle: 'auto', glowStrength: 0 } })
assert(defaultOut.cssVars['--material-grain-opacity'] === '0', 'default grain off')
assert(defaultOut.cssVars['--material-pane-gradient'] === 'none', 'default pane gradient off')

const irid = materialPresetById('iridescent')
assert(irid != null, 'iridescent preset exists')
const iridOut = buildTheme({
  ...input,
  material: irid.material,
  chromaDerive: { iceDepth: 0.8 },
  mode: 'light',
})
assert(iridOut.cssVars['--material-pane-gradient'] !== 'none', 'iridescent pane sheen emitted')
assert(iridOut.cssVars['--material-accent-gradient'] !== 'none', 'iridescent accent gradient emitted')
assert(
  iridOut.cssVars['--material-pane-gradient'] !== iridOut.cssVars['--material-accent-gradient'],
  'iridescent pane vs accent gradients differ',
)

console.log('[SUCCESS]: material-snapshot-test passed', hash.slice(0, 12))
