/** OKLCH derivation + WCAG contrast checks for generated theme. */

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { deriveThemeSpec } from '../src/lib/theme/deriveTheme'
import { PALETTE_PROPOSAL_TEMPLATES } from '../src/lib/theme/paletteProposalTemplates'
import { glassForPreset, systemForPreset, THEME_PRESETS } from '../src/lib/theme/themePresets'
import darkAnchorsFile from '../src/lib/theme/anchors.dark.json'
import { adjustOklch, contrastRatio, hexToOklch, mixOklch, oklchToHex } from '../src/lib/theme/oklch'
import { defaultDeriveForMode, type ThemeAnchors, type ThemeInput, type ThemeMode, type ThemeSystemColors } from '../src/lib/theme/types'

function hueDrift(a: number, b: number): number {
  const d = Math.abs(a - b)
  return Math.min(d, 360 - d)
}

function anchorSeparatesFromSurface(surface: string, color: string): boolean {
  const s = hexToOklch(surface)!
  const c = hexToOklch(color)!
  const dL = Math.abs(s.L - c.L)
  const dH = hueDrift(s.h, c.h)
  return dL >= 0.12 || dH >= 18
}

function assertPresetBundle(
  presetId: string,
  mode: ThemeMode,
  anchors: ThemeAnchors,
  glass: ThemeInput['glass'],
  system: ThemeSystemColors,
) {
  const out = buildTheme({
    ...input,
    anchors,
    glass,
    mode,
    derive: defaultDeriveForMode(mode),
    status: {
      ...input.status,
      info: system.info,
      warn: system.warn,
      successText: system.success,
      error: system.error,
      fail: system.error,
      block: system.error,
    },
  })
  assert(
    contrastRatio(out.cssVars['--ink'], out.cssVars['--ice']) >= 4.5,
    `${presetId} ${mode} ink/ice ${contrastRatio(out.cssVars['--ink'], out.cssVars['--ice']).toFixed(2)}`,
  )
  assert(
    contrastRatio(out.cssVars['--ink'], out.cssVars['--palette-100']) >= 4.5,
    `${presetId} ${mode} ink/palette-100`,
  )
  assert(
    contrastRatio(out.cssVars['--edge'], out.cssVars['--ice']) >= 3.0,
    `${presetId} ${mode} edge/ice ${contrastRatio(out.cssVars['--edge'], out.cssVars['--ice']).toFixed(2)}`,
  )
  if (mode === 'dark') {
    assert(
      contrastRatio(out.cssVars['--jump'], out.cssVars['--ice-surface']) >= 3.0,
      `${presetId} ${mode} jump/ice-surface ${contrastRatio(out.cssVars['--jump'], out.cssVars['--ice-surface']).toFixed(2)}`,
    )
  }
  for (const key of ['elements', 'path', 'annotations'] as const) {
    assert(
      anchorSeparatesFromSurface(anchors.surface, anchors[key]),
      `${presetId} ${mode} ${key} separates from surface`,
    )
  }
}

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const input = JSON.parse(
  readFileSync(join(root, 'src/lib/theme/anchors.default.json'), 'utf8'),
) as ThemeInput

// OKLCH roundtrip sanity
const sample = '#007aff'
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

const purpleTint = '#d000fa'
const purpleDerived = deriveThemeSpec({ ...input.anchors, tint: purpleTint }, input.glass)
const purpleHue = hexToOklch(purpleTint)!.h
const p200Hue = hexToOklch(purpleDerived.palette['200'])!.h
let tintHueDrift = Math.abs(p200Hue - purpleHue)
if (tintHueDrift > 180) tintHueDrift = 360 - tintHueDrift
assert(tintHueDrift < 25, `purple tint frost drift ${tintHueDrift.toFixed(1)}° (p200 ${purpleDerived.palette['200']})`)

const blackDerived = deriveThemeSpec({ ...input.anchors, tint: '#000000' }, input.glass)
assert(hexToOklch(blackDerived.palette['200'])!.C < 0.02, 'black tint stays achromatic frost')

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
assert(!output.cssVars['--glass-bg'].includes('255, 255, 255'), 'glass-bg uses palette scrim')
assert(!output.cssVars['--surface-input'].includes('255, 255, 255'), 'surface-input uses palette scrim')
assert(output.cssVars['--surface-knob'], 'surface-knob token present')
assert(contrastRatio(edge, ice) >= 3.0, `edge/ice contrast ${contrastRatio(edge, ice).toFixed(2)} < 3`)

for (const [id, lane] of Object.entries(output.trackLanes)) {
  assert(/^#[0-9a-f]{6}$/i.test(lane.color), `lane ${id} color invalid: ${lane.color}`)
  assert(lane.clip.startsWith('rgba('), `lane ${id} clip invalid`)
}

assert(
  output.trackLanes.theatrical?.clip.includes('0, 199, 190') ||
    output.trackLanes.theatrical?.clip.includes('0,199,190'),
  'theatrical clip uses path anchor RGB',
)

assert(derived.blade.path === input.anchors.path, 'blade.path = path anchor')
assert(derived.annotations.ember === input.anchors.annotations, 'ember = annotations anchor')
assert(output.cssVars['--fail'] === input.status.fail, 'fail from fixed status')
assert(output.cssVars['--success'] === output.cssVars['--status-success-text'], 'success alias = good')
assert(output.cssVars['--warn-rgb'] === '255, 149, 0', 'warn-rgb derived from status.warn hex')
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

for (const proposal of PALETTE_PROPOSAL_TEMPLATES) {
  const proposalInput: ThemeInput = {
    ...input,
    anchors: proposal.anchors,
    mode: 'light',
    derive: defaultDeriveForMode('light'),
    status: { ...input.status, info: proposal.anchors.chrome },
  }
  const proposalOut = buildTheme(proposalInput)
  const proposalIce = proposalOut.cssVars['--ice']
  const proposalInk = proposalOut.cssVars['--ink']
  const proposalEdge = proposalOut.cssVars['--edge']
  assert(
    contrastRatio(proposalInk, proposalIce) >= 4.5,
    `${proposal.id}: ink/ice ${contrastRatio(proposalInk, proposalIce).toFixed(2)} < 4.5`,
  )
  assert(
    contrastRatio(proposalEdge, proposalIce) >= 3.0,
    `${proposal.id}: edge/ice ${contrastRatio(proposalEdge, proposalIce).toFixed(2)} < 3`,
  )
}

for (const preset of THEME_PRESETS) {
  assertPresetBundle(preset.id, 'light', preset.anchors, preset.glass, preset.system)
  if (preset.darkAnchors) {
    const darkGlass = glassForPreset(preset, 'dark')
    assertPresetBundle(
      preset.id,
      'dark',
      preset.darkAnchors,
      darkGlass,
      systemForPreset(preset, 'dark'),
    )
    const nightOut = buildTheme({
      ...input,
      anchors: preset.darkAnchors,
      glass: darkGlass,
      mode: 'dark',
      derive: defaultDeriveForMode('dark'),
      status: {
        ...input.status,
        info: preset.darkAnchors.chrome,
        warn: systemForPreset(preset, 'dark').warn,
        successText: systemForPreset(preset, 'dark').success,
      },
    })
    assert(
      nightOut.cssVars['--ice'].toLowerCase() !== preset.darkAnchors.chrome.toLowerCase(),
      `${preset.id} dark ice distinct from chrome`,
    )
  }
}

const catppuccin = THEME_PRESETS.find((p) => p.id === 'catppuccin')
assert(catppuccin, 'catppuccin preset present')
assert(catppuccin!.anchors.elements === '#1e66f5', 'catppuccin latte blue elements')
assert(catppuccin!.anchors.chrome === '#8839ef', 'catppuccin latte mauve chrome')
assert(catppuccin!.darkAnchors?.surface === '#1e1e2e', 'catppuccin mocha base')
assert(catppuccin!.darkSystem?.warn === '#f9e2af', 'catppuccin mocha yellow warn')
assert(catppuccin!.darkGlass?.border === 0.1, 'catppuccin mocha border')
assert(catppuccin!.darkChromaDerive?.rinkGlowStrength === 0.5, 'catppuccin mocha rink glow')

const tangerine = THEME_PRESETS.find((p) => p.id === 'tangerine')!
assert(tangerine.anchors.path === '#0a8f8a', 'tangerine teal path')
assert(tangerine.anchors.elements === '#1a6578', 'tangerine cool elements')

const darkAnchors = (darkAnchorsFile as { anchors: ThemeAnchors }).anchors
const darkInput: ThemeInput = {
  ...input,
  anchors: darkAnchors,
  mode: 'dark',
  derive: defaultDeriveForMode('dark'),
  status: { ...input.status, info: darkAnchors.chrome },
}
const darkOut = buildTheme(darkInput)
assert(
  contrastRatio(darkOut.cssVars['--ink'], darkOut.cssVars['--ice']) >= 4.5,
  `dark-proof ink/ice ${contrastRatio(darkOut.cssVars['--ink'], darkOut.cssVars['--ice']).toFixed(2)}`,
)
assert(
  contrastRatio(darkOut.cssVars['--edge'], darkOut.cssVars['--ice']) >= 3.0,
  `dark-proof edge/ice`,
)
const darkNoGlow = buildTheme({
  ...darkInput,
  derive: { ...defaultDeriveForMode('dark'), glowStrength: 0 },
})
assert(!darkNoGlow.cssVars['--shadow-ink-pane'].includes(', 0 0'), 'glowStrength 0 = border only')
const darkWithGlow = buildTheme({
  ...darkInput,
  derive: { ...defaultDeriveForMode('dark'), glowStrength: 0.5 },
})
assert(darkWithGlow.cssVars['--shadow-ink-pane'].includes(', 0 0'), 'glowStrength > 0 adds blur layer')
const rinkNoGlow = buildTheme({
  ...input,
  derive: { ...defaultDeriveForMode('light'), rinkGlowStrength: 0 },
})
assert(rinkNoGlow.cssVars['--rink-surface-filter'] === 'none', 'rinkGlowStrength 0 = no rink filter')
const rinkFullGlow = buildTheme({
  ...input,
  derive: { ...defaultDeriveForMode('light'), rinkGlowStrength: 1 },
})
assert(
  rinkFullGlow.cssVars['--rink-surface-filter'].includes('drop-shadow'),
  'rinkGlowStrength 1 emits rink drop-shadow',
)
assert(
  contrastRatio(darkOut.cssVars['--jump'], darkOut.cssVars['--ice-surface']) >= 3.0,
  'dark-proof jump on ice-surface',
)

console.log('[SUCCESS]: theme-derivation-test passed')
console.log(`  palette: ${derived.palette['100']} → ${derived.palette['400']}`)
console.log(`  lane elements: ${output.trackLanes.elements?.color}`)
console.log(`  lane notes: ${output.trackLanes.expression?.color}`)
