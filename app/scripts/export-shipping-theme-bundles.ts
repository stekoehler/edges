/** Export coach shipping themes as JSON review bundles (code layer for visual QA handoff). */

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import defaultInput from '../src/lib/theme/anchors.default.json'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { coachThemePresets } from '../src/lib/theme/themeCatalog'
import {
  anchorsForPreset,
  chromaDeriveForPreset,
  materialForPreset,
  systemForPreset,
  type ThemePreset,
} from '../src/lib/theme/themePresets'
import type { StudioThemePrefs } from '../src/lib/studio/studioTheme'
import type { ThemeInput, ThemeMode } from '../src/lib/theme/types'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const repo = join(root, '..')
const outDir = join(repo, 'docs/shipping-themes')
const bundlesDir = join(outDir, 'bundles')

function presetSourceFiles(preset: ThemePreset): string[] {
  if (preset.materialBundle || preset.darkMaterialBundle) {
    return ['app/src/lib/theme/showcasePresets.ts']
  }
  if (preset.group === 'community') {
    return ['app/src/lib/theme/themePresets.ts (COMMUNITY_PRESETS)']
  }
  if (preset.group === 'faithful' || preset.group === 'adventurous') {
    return [
      'app/src/lib/theme/paletteProposalTemplates.ts',
      'app/src/lib/theme/paletteProposalDark.ts',
    ]
  }
  return ['app/src/lib/theme/themePresets.ts (THEME_SHIPPED_PRESETS)']
}

function prefsForPreset(preset: ThemePreset, mode: ThemeMode): StudioThemePrefs {
  return {
    anchors: anchorsForPreset(preset, mode),
    material: structuredClone(materialForPreset(preset, mode)),
    chromaDerive: chromaDeriveForPreset(preset, mode),
    system: systemForPreset(preset, mode),
    mode,
    presetId: preset.id,
    materialId:
      preset.materialId ?? (preset.materialBundle || preset.darkMaterialBundle ? null : 'default'),
  }
}

function pickCssVars(cssVars: Record<string, string>): Record<string, string> {
  const prefixes = [
    '--ice',
    '--ink',
    '--edge',
    '--accent',
    '--blade',
    '--surface-',
    '--glass-',
    '--material-',
    '--shadow-ink-pane',
    '--rink-',
    '--border-frost',
    '--status-',
    '--fail',
    '--success',
  ]
  return Object.fromEntries(
    Object.entries(cssVars)
      .filter(([key]) => prefixes.some((p) => key === p || key.startsWith(p)))
      .sort(([a], [b]) => a.localeCompare(b)),
  )
}

function presetAuthoring(preset: ThemePreset) {
  return {
    id: preset.id,
    label: preset.label,
    tier: preset.tier,
    modes: preset.modes,
    group: preset.group,
    description: preset.description,
    anchors: preset.anchors,
    darkAnchors: preset.darkAnchors,
    glass: preset.glass,
    system: preset.system,
    darkSystem: preset.darkSystem,
    materialId: preset.materialId,
    chromaDerive: preset.chromaDerive,
    darkChromaDerive: preset.darkChromaDerive,
    darkGlass: preset.darkGlass,
    hasMaterialBundle: Boolean(preset.materialBundle),
    hasDarkMaterialBundle: Boolean(preset.darkMaterialBundle),
  }
}

function exportBundle(preset: ThemePreset, mode: ThemeMode) {
  const prefs = prefsForPreset(preset, mode)
  const input: ThemeInput = {
    ...(defaultInput as ThemeInput),
    anchors: prefs.anchors,
    material: prefs.material,
    chromaDerive: prefs.chromaDerive,
    mode: prefs.mode,
    status: {
      ...(defaultInput as ThemeInput).status,
      info: prefs.anchors.chrome,
      warn: prefs.system.warn,
      successText: prefs.system.success,
      fail: prefs.system.warn,
    },
  }
  const output = buildTheme(input)
  const slug = `${preset.id}-${mode}`
  return {
    slug,
    screenshot: `screenshots/${slug}.png`,
    bundleVersion: 1,
    exportedAt: new Date().toISOString(),
    preset: {
      id: preset.id,
      label: preset.label,
      mode,
    },
    sourceFiles: presetSourceFiles(preset),
    authoring: presetAuthoring(preset),
    runtime: {
      prefs,
      cssVars: pickCssVars(output.cssVars),
      trackLanes: output.trackLanes,
      accents: output.accents,
    },
  }
}

mkdirSync(bundlesDir, { recursive: true })
mkdirSync(join(outDir, 'screenshots'), { recursive: true })

const manifest: {
  description: string
  light: string[]
  dark: string[]
  entries: { slug: string; presetId: string; label: string; mode: ThemeMode; bundle: string; screenshot: string }[]
} = {
  description: 'Coach shipping theme review kit — pair each bundle JSON with its screenshot.',
  light: coachThemePresets('light').map((p) => p.id),
  dark: coachThemePresets('dark').map((p) => p.id),
  entries: [],
}

for (const mode of ['light', 'dark'] as const) {
  for (const preset of coachThemePresets(mode)) {
    const bundle = exportBundle(preset, mode)
    const bundlePath = join(bundlesDir, `${bundle.slug}.json`)
    writeFileSync(bundlePath, `${JSON.stringify(bundle, null, 2)}\n`)
    manifest.entries.push({
      slug: bundle.slug,
      presetId: preset.id,
      label: preset.label,
      mode,
      bundle: `bundles/${bundle.slug}.json`,
      screenshot: bundle.screenshot,
    })
  }
}

writeFileSync(join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)

console.log(`[SUCCESS]: exported ${manifest.entries.length} shipping theme bundles to docs/shipping-themes/`)
