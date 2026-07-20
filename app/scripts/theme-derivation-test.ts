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

const mixed = mixOklch(input.anchors.surface, input.anchors.chrome, 0.5)
assert(/^#[0-9a-f]{6}$/i.test(mixed), `mixOklch invalid: ${mixed}`)

const tuned = adjustOklch(input.anchors.chrome, { l: -0.05 })
assert(/^#[0-9a-f]{6}$/i.test(tuned), `adjustOklch invalid: ${tuned}`)

const derived = deriveThemeSpec(input.anchors, input.glass)
assert(derived.palette['100'] === input.anchors.surface, 'palette-100 = surface anchor')
assert(derived.palette['400'] === input.anchors.elements, 'palette-400 = elements anchor')
const tinted = deriveThemeSpec({ ...input.anchors, tint: '#c45a8a' }, input.glass)
assert(tinted.palette['200'] !== derived.palette['200'], 'tint shifts frost ladder')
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
  'theatrical clip uses path anchor RGB',
)

assert(derived.blade.path === input.anchors.path, 'blade.path = path anchor')
assert(derived.annotations.ember === input.anchors.annotations, 'ember = annotations anchor')
assert(output.cssVars['--fail'] === input.status.fail, 'fail from fixed status')
assert(output.cssVars['--success'] === output.cssVars['--status-success-text'], 'success alias = good')
assert(output.cssVars['--warn-rgb'] === '154, 69, 0', 'warn-rgb derived from status.warn hex')
assert(derived.semantics.jump === input.anchors.elements, 'jump semantic = elements anchor')
assert(output.trackLanes.elements?.color === input.anchors.elements, 'elements lane = elements anchor')
assert(derived.blade.movement === output.accents.sage, 'sage accent from blade family')

const pathHue = hexToOklch(input.anchors.path)!.h
for (const [name, hex] of Object.entries(derived.blade)) {
  const h = hexToOklch(hex)!.h
  const dh = Math.min(Math.abs(h - pathHue), 360 - Math.abs(h - pathHue))
  assert(dh < 4, `blade.${name} hue drift ${dh.toFixed(1)}° from path`)
}
const annHue = hexToOklch(input.anchors.annotations)!.h
for (const [name, hex] of Object.entries(derived.annotations)) {
  const h = hexToOklch(hex)!.h
  const dh = Math.min(Math.abs(h - annHue), 360 - Math.abs(h - annHue))
  assert(dh < 4, `annotations.${name} hue drift ${dh.toFixed(1)}° from anchor`)
}

console.log('[SUCCESS]: theme-derivation-test passed')
console.log(`  palette: ${derived.palette['100']} → ${derived.palette['400']}`)
console.log(`  lane elements: ${output.trackLanes.elements?.color}`)
console.log(`  lane notes: ${output.trackLanes.expression?.color}`)
