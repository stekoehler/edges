/** Curated studio theme presets — coach-facing anchor + glass bundles. */

import { PALETTE_PROPOSAL_TEMPLATES, type PaletteProposalGroup } from './paletteProposalTemplates'
import { darkBundleForProposal } from './paletteProposalDark'
import {
  DEFAULT_GLASS_DARK,
  defaultDeriveForMode,
  DEFAULT_CHROMA_DERIVE,
  type ThemeAnchors,
  type ThemeGlassConfig,
  type ThemeMode,
  type ThemeSystemColors,
} from './types'
import {
  defaultMaterial,
  glassConfigFromMaterial,
  materialEqual,
  materialForMode,
  materialFromLegacy,
  type Material,
} from './material'
import type { ChromaDerive } from './types'
import defaultInput from './anchors.default.json'
import darkAnchorsFile from './anchors.dark.json'
import { SHOWCASE_THEME_PRESETS } from './showcasePresets'
import type { ThemeInput } from './types'

const shipped = defaultInput as ThemeInput
const darkAnchors = (darkAnchorsFile as { anchors: ThemeAnchors }).anchors

const defaultSystem = (): ThemeSystemColors => ({
  warn: shipped.status.warn,
  success: shipped.status.successText,
  error: shipped.status.error,
  info: shipped.status.info,
})

export type ThemePresetGroup = 'shipped' | 'showcase' | PaletteProposalGroup | 'community'

export type ThemeCatalogTier = 'shipping' | 'archived' | 'wip'

export const THEME_PRESET_GROUP_ORDER: ThemePresetGroup[] = [
  'shipped',
  'showcase',
  'faithful',
  'adventurous',
  'community',
]

export const THEME_PRESET_GROUP_LABELS: Record<ThemePresetGroup, string> = {
  shipped: 'Shipped',
  showcase: 'Showcase',
  faithful: 'Faithful',
  adventurous: 'Adventurous',
  community: 'Community',
}

export interface ThemePreset {
  id: string
  label: string
  tier: ThemeCatalogTier
  modes: ThemeMode[]
  anchors: ThemeAnchors
  glass: ThemeGlassConfig
  system: ThemeSystemColors
  /** Paired dark warn/success when they differ from light (e.g. Catppuccin). */
  darkSystem?: ThemeSystemColors
  group: ThemePresetGroup
  description?: string
  /** Paired dark anchors — Light/Dark toggle swaps bundle. */
  darkAnchors?: ThemeAnchors
  /** Full material bundle — gradient, grain, pointer; chroma-only presets omit this. */
  materialBundle?: Material
  /** Dev material chip id when bundle maps to a known preset. */
  materialId?: string
  /** Optional rink field overrides for bundled appearances. */
  chromaDerive?: Partial<ChromaDerive>
  /** Dark-mode material when light/dark bundles diverge (legacy paired presets). */
  darkMaterialBundle?: Material
  /** Dark-mode rink field overrides when they differ from light. */
  darkChromaDerive?: Partial<ChromaDerive>
  /** Dark-mode glass chrome overrides (default dark zeros border/edge/highlight). */
  darkGlass?: Partial<Pick<ThemeGlassConfig, 'border' | 'edge' | 'highlight'>>
}

export { PALETTE_PROPOSAL_TEMPLATES }

/** Retired chip ids → base preset + mode (localStorage / bookmarks). */
export const LEGACY_PRESET_REDIRECT: Record<string, { id: string; mode: ThemeMode }> = {
  ember: { id: 'lavender', mode: 'light' },
  'dark-proof': { id: 'ice', mode: 'dark' },
  'glacier-night': { id: 'glacier', mode: 'dark' },
  'aurora-night': { id: 'aurora', mode: 'dark' },
  'dusk-ice-night': { id: 'dusk-ice', mode: 'dark' },
  'sencha-night': { id: 'sencha', mode: 'dark' },
  'wine-night': { id: 'wine', mode: 'dark' },
  'nocturne-night': { id: 'nocturne', mode: 'dark' },
}

const PROPOSAL_CATALOG: Record<string, { tier: ThemeCatalogTier; modes: ThemeMode[] }> = {
  glacier: { tier: 'archived', modes: ['light', 'dark'] },
  aurora: { tier: 'wip', modes: ['light', 'dark'] },
  'dusk-ice': { tier: 'archived', modes: ['light', 'dark'] },
  sencha: { tier: 'archived', modes: ['light', 'dark'] },
  wine: { tier: 'archived', modes: ['light', 'dark'] },
  nocturne: { tier: 'shipping', modes: ['dark'] },
}

export function anchorsForPreset(preset: ThemePreset, mode: ThemeMode): ThemeAnchors {
  if (mode === 'dark' && preset.darkAnchors) return { ...preset.darkAnchors }
  return { ...preset.anchors }
}

export function glassForPreset(preset: ThemePreset, mode: ThemeMode): ThemeGlassConfig {
  if (mode === 'dark') {
    return { ...preset.glass, ...DEFAULT_GLASS_DARK, ...(preset.darkGlass ?? {}) }
  }
  return { ...preset.glass }
}

export function materialForPreset(preset: ThemePreset, mode: ThemeMode): Material {
  if (mode === 'dark' && preset.darkMaterialBundle) {
    return structuredClone(preset.darkMaterialBundle)
  }
  if (preset.materialBundle) {
    return materialForMode(structuredClone(preset.materialBundle), mode)
  }
  const glass = glassForPreset(preset, mode)
  const derive = defaultDeriveForMode(mode)
  const material = materialFromLegacy(glass, derive)
  if (mode === 'dark' && preset.darkGlass) return material
  return materialForMode(material, mode)
}

export function chromaDeriveForPreset(preset: ThemePreset, mode: ThemeMode): ChromaDerive {
  if (mode === 'dark' && preset.darkChromaDerive) {
    return { ...DEFAULT_CHROMA_DERIVE, ...preset.darkChromaDerive }
  }
  return { ...DEFAULT_CHROMA_DERIVE, ...(preset.chromaDerive ?? { iceDepth: 0 }) }
}

export function systemForPreset(preset: ThemePreset, mode: ThemeMode): ThemeSystemColors {
  if (mode === 'dark' && preset.darkSystem) return { ...preset.darkSystem }
  return { ...preset.system }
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
  return (
    a.warn.toLowerCase() === b.warn.toLowerCase() &&
    a.success.toLowerCase() === b.success.toLowerCase() &&
    a.error.toLowerCase() === b.error.toLowerCase() &&
    a.info.toLowerCase() === b.info.toLowerCase()
  )
}

export const THEME_SHIPPED_PRESETS: ThemePreset[] = [
  {
    id: 'ice',
    label: 'Ice',
    tier: 'shipping',
    modes: ['light', 'dark'],
    group: 'shipped',
    anchors: { ...shipped.anchors },
    glass: { ...shipped.glass },
    system: defaultSystem(),
    darkAnchors: { ...darkAnchors },
  },
  {
    id: 'frost',
    label: 'Frost',
    tier: 'shipping',
    modes: ['light', 'dark'],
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
      elements: '#58a8e0',
      path: '#18b0c4',
      annotations: '#d86a58',
      tint: '#3a5870',
      chrome: '#4a80b8',
    },
  },
  {
    id: 'lavender',
    label: 'Lavender',
    tier: 'shipping',
    modes: ['light'],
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
    system: { ...defaultSystem(), warn: '#9a4500', success: '#3d8b5c' },
  },
  {
    id: 'slate',
    label: 'Slate',
    tier: 'shipping',
    modes: ['light', 'dark'],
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

const THEME_WIP_PRESETS: ThemePreset[] = [
  {
    id: 'tangerine',
    label: 'Tangerine',
    tier: 'wip',
    modes: ['light', 'dark'],
    group: 'shipped',
    description: 'Warm orange UI chrome; cool teal elements and blade — contrast palette.',
    anchors: {
      surface: '#fff6f2',
      ink: '#2e1c18',
      slate: '#7a6660',
      elements: '#1a6578',
      path: '#0a8f8a',
      annotations: '#4a4543',
      tint: '#ff6600',
      chrome: '#e65500',
    },
    glass: { ...shipped.glass, saturation: 1.28 },
    system: { ...defaultSystem(), warn: '#c04000', success: '#2d8a4e' },
    darkAnchors: {
      surface: '#1a1210',
      ink: '#f5ebe6',
      slate: '#8a7068',
      elements: '#52b8c8',
      path: '#2ab8a0',
      annotations: '#a39a94',
      tint: '#8a3820',
      chrome: '#e05828',
    },
  },
]

const proposalPresets: ThemePreset[] = PALETTE_PROPOSAL_TEMPLATES.map((t) => {
  const dark = darkBundleForProposal(t.id)
  const catalog = PROPOSAL_CATALOG[t.id] ?? { tier: 'archived' as const, modes: ['light', 'dark'] as ThemeMode[] }
  return {
    id: t.id,
    label: t.label,
    tier: catalog.tier,
    modes: catalog.modes,
    group: t.group,
    description: t.description,
    anchors: { ...t.anchors },
    glass: { ...t.glass },
    system: { ...t.system },
    darkAnchors: dark ? { ...dark.anchors } : undefined,
  }
})

const COMMUNITY_PRESETS: ThemePreset[] = [
  {
    id: 'catppuccin',
    label: 'Catppuccin',
    tier: 'shipping',
    modes: ['light', 'dark'],
    group: 'community',
    description: 'Catppuccin Latte / Mocha — Blue elements, Mauve chrome, Teal path.',
    anchors: {
      surface: '#eff1f5',
      ink: '#4c4f69',
      slate: '#6c6f85',
      elements: '#1e66f5',
      path: '#179299',
      annotations: '#d20f39',
      tint: '#7287fd',
      chrome: '#8839ef',
    },
    glass: { ...shipped.glass },
    system: { ...defaultSystem(), warn: '#df8e1d', success: '#40a02b' },
    materialBundle: { ...defaultMaterial(), pane: { kind: 'glass' } },
    darkMaterialBundle: { ...materialForMode(defaultMaterial(), 'dark'), pane: { kind: 'glass' }, border: 0.1 },
    darkSystem: { ...defaultSystem(), warn: '#f9e2af', success: '#a6e3a1' },
    darkAnchors: {
      surface: '#1e1e2e',
      ink: '#cdd6f4',
      slate: '#a6adc8',
      elements: '#89b4fa',
      path: '#94e2d5',
      annotations: '#f38ba8',
      tint: '#b4befe',
      chrome: '#cba6f7',
    },
    darkGlass: { border: 0.1 },
    darkChromaDerive: { rinkGlowStrength: 0.5 },
  },
]

/** Shipped presets + showcase bundles + palette proposals + community themes. */
export const THEME_PRESETS: ThemePreset[] = [
  ...THEME_SHIPPED_PRESETS,
  ...SHOWCASE_THEME_PRESETS,
  ...proposalPresets,
  ...COMMUNITY_PRESETS,
  ...THEME_WIP_PRESETS,
]

export function themePresetById(id: string): ThemePreset | undefined {
  const resolved = LEGACY_PRESET_REDIRECT[id]?.id ?? id
  return THEME_PRESETS.find((p) => p.id === resolved)
}

/** Match active prefs to a preset chip (light or dark anchor bundle). */
export function matchThemePreset(
  anchors: ThemeAnchors,
  materialOrGlass: Material | ThemeGlassConfig,
  system: ThemeSystemColors,
  mode: ThemeMode = 'light',
): ThemePreset | null {
  for (const preset of THEME_PRESETS) {
    const bundleSystem = systemForPreset(preset, mode)
    if (!systemEqual(bundleSystem, system)) continue
    const bundleAnchors = anchorsForPreset(preset, mode)
    if (!anchorsEqual(bundleAnchors, anchors)) continue

    if (preset.materialBundle || preset.darkMaterialBundle) {
      if (!('veilStrength' in materialOrGlass)) continue
      const bundleMaterial = materialForPreset(preset, mode)
      if (materialEqual(bundleMaterial, materialOrGlass)) return preset
      continue
    }

    const glass =
      'veilStrength' in materialOrGlass
        ? glassConfigFromMaterial(materialOrGlass)
        : materialOrGlass
    const bundleGlass = glassForPreset(preset, mode)
    if (glassEqual(bundleGlass, glass)) return preset
  }
  return null
}

/** Find preset when toggling mode — matches current light or dark anchor bundle. */
export function findThemePresetForToggle(
  anchors: ThemeAnchors,
  system: ThemeSystemColors,
): ThemePreset | null {
  for (const preset of THEME_PRESETS) {
    if (anchorsEqual(preset.anchors, anchors) && systemEqual(preset.system, system)) return preset
    if (preset.darkAnchors && anchorsEqual(preset.darkAnchors, anchors)) {
      const darkSystem = systemForPreset(preset, 'dark')
      if (systemEqual(darkSystem, system)) return preset
    }
  }
  return null
}
