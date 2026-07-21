/** Curated studio theme presets — coach-facing anchor + glass bundles. */

import { PALETTE_PROPOSAL_TEMPLATES, type PaletteProposalGroup } from './paletteProposalTemplates'
import { darkBundleForProposal } from './paletteProposalDark'
import { glassForMode, type ThemeAnchors, type ThemeGlassConfig, type ThemeMode, type ThemeSystemColors } from './types'
import defaultInput from './anchors.default.json'
import darkAnchorsFile from './anchors.dark.json'
import type { ThemeInput } from './types'

const shipped = defaultInput as ThemeInput
const darkAnchors = (darkAnchorsFile as { anchors: ThemeAnchors }).anchors

const defaultSystem = (): ThemeSystemColors => ({
  warn: shipped.status.warn,
  success: shipped.status.successText,
})

export type ThemePresetGroup = 'shipped' | PaletteProposalGroup

export interface ThemePreset {
  id: string
  label: string
  anchors: ThemeAnchors
  glass: ThemeGlassConfig
  system: ThemeSystemColors
  group: ThemePresetGroup
  description?: string
  /** Paired dark anchors — Light/Dark toggle swaps bundle. */
  darkAnchors?: ThemeAnchors
}

export { PALETTE_PROPOSAL_TEMPLATES }

/** Retired chip ids → base preset + mode (localStorage / bookmarks). */
export const LEGACY_PRESET_REDIRECT: Record<string, { id: string; mode: ThemeMode }> = {
  'dark-proof': { id: 'ice', mode: 'dark' },
  'glacier-night': { id: 'glacier', mode: 'dark' },
  'aurora-night': { id: 'aurora', mode: 'dark' },
  'dusk-ice-night': { id: 'dusk-ice', mode: 'dark' },
  'sencha-night': { id: 'sencha', mode: 'dark' },
  'wine-night': { id: 'wine', mode: 'dark' },
  'nocturne-night': { id: 'nocturne', mode: 'dark' },
}

export function anchorsForPreset(preset: ThemePreset, mode: ThemeMode): ThemeAnchors {
  if (mode === 'dark' && preset.darkAnchors) return { ...preset.darkAnchors }
  return { ...preset.anchors }
}

export function glassForPreset(preset: ThemePreset, mode: ThemeMode): ThemeGlassConfig {
  return glassForMode(preset.glass, mode)
}

export const ANCHOR_KEYS: (keyof ThemeAnchors)[] = [
  'surface',
  'ink',
  'slate',
  'elements',
  'path',
  'annotations',
  'tint',
  'chrome',
]

const GLASS_KEYS: (keyof ThemeGlassConfig)[] = [
  'paneBg',
  'paneHeader',
  'border',
  'edge',
  'highlight',
  'blur',
  'saturation',
  'veil',
  'faint',
  'insetHighlight',
]

export function anchorsEqual(a: ThemeAnchors, b: ThemeAnchors): boolean {
  return ANCHOR_KEYS.every((k) => a[k].toLowerCase() === b[k].toLowerCase())
}

export function glassEqual(a: ThemeGlassConfig, b: ThemeGlassConfig): boolean {
  return GLASS_KEYS.every((k) => {
    const av = a[k]
    const bv = b[k]
    if (av === undefined && bv === undefined) return true
    return av === bv
  })
}

export function systemEqual(a: ThemeSystemColors, b: ThemeSystemColors): boolean {
  return a.warn.toLowerCase() === b.warn.toLowerCase() && a.success.toLowerCase() === b.success.toLowerCase()
}

export const THEME_SHIPPED_PRESETS: ThemePreset[] = [
  {
    id: 'ice',
    label: 'Ice',
    group: 'shipped',
    anchors: { ...shipped.anchors },
    glass: { ...shipped.glass },
    system: defaultSystem(),
    darkAnchors: { ...darkAnchors },
  },
  {
    id: 'frost',
    label: 'Frost',
    group: 'shipped',
    anchors: {
      surface: '#f0f7fb',
      ink: '#243d55',
      slate: '#5a6672',
      elements: '#3a7fc4',
      path: '#00a8c4',
      annotations: '#c24e42',
      tint: '#5f8fbf',
      chrome: '#5f8fbf',
    },
    glass: { ...shipped.glass },
    system: defaultSystem(),
    darkAnchors: {
      surface: '#141e26',
      ink: '#e4eef6',
      slate: '#7a8a98',
      elements: '#4a90c8',
      path: '#18b0c4',
      annotations: '#d86a58',
      tint: '#3a5870',
      chrome: '#4a80b8',
    },
  },
  {
    id: 'ember',
    label: 'Ember',
    group: 'shipped',
    anchors: {
      surface: '#faf6f3',
      ink: '#3a322c',
      slate: '#6e6660',
      elements: '#7a6aab',
      path: '#0a9e8f',
      annotations: '#d94a38',
      tint: '#a892b8',
      chrome: '#8f7a9e',
    },
    glass: { ...shipped.glass, saturation: 1.25 },
    system: { warn: '#9a4500', success: '#3d8b5c' },
    darkAnchors: {
      surface: '#1e1a18',
      ink: '#ece8e4',
      slate: '#8a8280',
      elements: '#9a88c0',
      path: '#2ab8a0',
      annotations: '#e07850',
      tint: '#6a5878',
      chrome: '#a088a8',
    },
  },
  {
    id: 'slate',
    label: 'Slate',
    group: 'shipped',
    anchors: {
      surface: '#f4f6f8',
      ink: '#2c3640',
      slate: '#525c66',
      elements: '#4a8aaa',
      path: '#3a9e95',
      annotations: '#b85c50',
      tint: '#6a7f94',
      chrome: '#6a7f94',
    },
    glass: { ...shipped.glass, paneBg: 0.14, paneHeader: 0.22, blur: 18 },
    system: defaultSystem(),
    darkAnchors: {
      surface: '#161c22',
      ink: '#e6eaee',
      slate: '#788898',
      elements: '#5a98b8',
      path: '#3aab9e',
      annotations: '#d07068',
      tint: '#4a6078',
      chrome: '#5a7890',
    },
  },
]

const proposalPresets: ThemePreset[] = PALETTE_PROPOSAL_TEMPLATES.map((t) => {
  const dark = darkBundleForProposal(t.id)
  return {
    id: t.id,
    label: t.label,
    group: t.group,
    description: t.description,
    anchors: { ...t.anchors },
    glass: { ...t.glass },
    system: { ...t.system },
    darkAnchors: dark ? { ...dark.anchors } : undefined,
  }
})

/** Shipped presets + palette proposal templates (docs/PALETTE_PROPOSALS.md). */
export const THEME_PRESETS: ThemePreset[] = [...THEME_SHIPPED_PRESETS, ...proposalPresets]

export function themePresetById(id: string): ThemePreset | undefined {
  const resolved = LEGACY_PRESET_REDIRECT[id]?.id ?? id
  return THEME_PRESETS.find((p) => p.id === resolved)
}

/** Match active prefs to a preset chip (light or dark anchor bundle). */
export function matchThemePreset(
  anchors: ThemeAnchors,
  glass: ThemeGlassConfig,
  system: ThemeSystemColors,
  mode: ThemeMode = 'light',
): ThemePreset | null {
  for (const preset of THEME_PRESETS) {
    if (!systemEqual(preset.system, system)) continue
    const bundleAnchors = anchorsForPreset(preset, mode)
    const bundleGlass = glassForPreset(preset, mode)
    if (anchorsEqual(bundleAnchors, anchors) && glassEqual(bundleGlass, glass)) {
      return preset
    }
  }
  return null
}

/** Find preset when toggling mode — matches current light or dark anchor bundle. */
export function findThemePresetForToggle(
  anchors: ThemeAnchors,
  system: ThemeSystemColors,
): ThemePreset | null {
  for (const preset of THEME_PRESETS) {
    if (!systemEqual(preset.system, system)) continue
    if (anchorsEqual(preset.anchors, anchors)) return preset
    if (preset.darkAnchors && anchorsEqual(preset.darkAnchors, anchors)) return preset
  }
  return null
}
