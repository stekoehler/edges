/** OKLCH derivation + WCAG contrast checks for generated theme. */

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { deriveThemeSpec } from '../src/lib/theme/deriveTheme'
import { adjustOklch, contrastRatio, hexToOklch, mixOklch, oklchToHex } from '../src/lib/theme/oklch'
import type { ThemeInput } from '../src/lib/theme/types'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const input = JSON.parse(
  readFileSync(join(root, 'src/lib/theme/anchors.default.json'), 'utf8'),
) as ThemeInput

// OKLCH roundtrip sanity
const sample = '#769fcd'
const roundtrip = oklchToHex(hexToOklch(sample)!)
assert(roundtrip.toLowerCase() === sample.toLowerCase(), `oklch roundtrip ${roundtrip} !== ${sample}`)

const mixed = mixOklch(input.anchors.surface, input.anchors.accent, 0.5)
assert(/^#[0-9a-f]{6}$/i.test(mixed), `mixOklch invalid: ${mixed}`)

const tuned = adjustOklch(input.anchors.accent, { l: -0.05 })
assert(/^#[0-9a-f]{6}$/i.test(tuned), `adjustOklch invalid: ${tuned}`)

const derived = deriveThemeSpec(input.anchors, input.glass)
assert(derived.palette['100'] === input.anchors.surface, 'palette-100 = surface anchor')
assert(derived.palette['400'] === input.anchors.accent, 'palette-400 = accent anchor')
assert(derived.progressFills.length === 8, 'progressFills length')

const output = buildTheme(input)
const ink = output.cssVars['--ink']
const ice = output.cssVars['--ice']
const edge = output.cssVars['--edge']

assert(contrastRatio(ink, ice) >= 4.5, `ink/ice contrast ${contrastRatio(ink, ice).toFixed(2)} < 4.5`)
assert(
  contrastRatio(ink, output.cssVars['--palette-100']) >= 4.5,
  `ink/palette-100 contrast too low`,
)
assert(derived.semantics.spin === input.anchors.slate, 'spin semantic = slate anchor')
assert(output.cssVars['--glass-bg'] === derived.glass.bg, 'glass-bg from deriveGlass')
assert(output.cssVars['--glass-edge'] === derived.glass.edge, 'glass-edge uses frost tint')
assert(contrastRatio(edge, ice) >= 3.0, `edge/ice contrast ${contrastRatio(edge, ice).toFixed(2)} < 3`)

for (const [id, lane] of Object.entries(output.trackLanes)) {
  assert(/^#[0-9a-f]{6}$/i.test(lane.color), `lane ${id} color invalid: ${lane.color}`)
  assert(lane.clip.startsWith('rgba('), `lane ${id} clip invalid`)
}

assert(
  output.trackLanes.theatrical?.clip.includes('4, 191, 173') ||
    output.trackLanes.theatrical?.clip.includes('4,191,173'),
  'theatrical clip uses teal anchor RGB',
)

console.log('[SUCCESS]: theme-derivation-test passed')
console.log(`  palette: ${derived.palette['100']} → ${derived.palette['400']}`)
console.log(`  lane elements: ${output.trackLanes.elements?.color}`)
console.log(`  lane notes: ${output.trackLanes.expression?.color}`)
