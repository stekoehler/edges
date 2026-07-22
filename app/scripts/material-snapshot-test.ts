/** Material preset snapshot — tier tokens + legacy aliases. */

import { createHash } from 'node:crypto'
import defaultInput from '../src/lib/theme/anchors.default.json'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { materialPresetById } from '../src/lib/theme/materialPresets'
import { tierToken } from '../src/lib/theme/materialTokenSchema'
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
assert(output.cssVars[tierToken('chrome', 'sheen')] !== 'none', 'liquid metal chrome sheen')
assert(output.cssVars['--material-pane-gradient'] !== 'none', 'legacy pane gradient alias')

const defaultOut = buildTheme({ ...input, mode: 'light', derive: { iceDepth: 0.8, veilStrength: 0.12, elevationStyle: 'auto', glowStrength: 0 } })
assert(defaultOut.cssVars['--material-grain-opacity'] === '0', 'default grain off')
assert(defaultOut.cssVars[tierToken('chrome', 'sheen')] === 'none', 'default chrome sheen off')

const irid = materialPresetById('iridescent')
assert(irid != null, 'iridescent preset exists')
const iridOut = buildTheme({
  ...input,
  material: irid.material,
  chromaDerive: { iceDepth: 0.8 },
  mode: 'light',
})
assert(iridOut.cssVars[tierToken('paneBody', 'sheen')] !== 'none', 'iridescent pane body sheen')
assert(iridOut.cssVars['--material-accent-gradient'] !== 'none', 'iridescent accent alias')
assert(
  iridOut.cssVars[tierToken('accent', 'sheen')] !== iridOut.cssVars[tierToken('paneBody', 'sheen')],
  'iridescent accent vs pane body differ',
)

console.log('[SUCCESS]: material-snapshot-test passed', hash.slice(0, 12))
