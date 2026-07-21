/** Curated studio theme presets — coach-facing anchor + glass bundles. */

import { PALETTE_PROPOSAL_TEMPLATES, type PaletteProposalGroup } from './paletteProposalTemplates'
import type { ThemeAnchors, ThemeGlassConfig, ThemeSystemColors } from './types'
import defaultInput from './anchors.default.json'
import type { ThemeInput } from './types'

const shipped = defaultInput as ThemeInput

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
}

export { PALETTE_PROPOSAL_TEMPLATES }

export const THEME_SHIPPED_PRESETS: ThemePreset[] = [
  {
    id: 'ice',
    label: 'Ice',
    group: 'shipped',
    anchors: { ...shipped.anchors },
    glass: { ...shipped.glass },
    system: defaultSystem(),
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
  },
]

const proposalPresets: ThemePreset[] = PALETTE_PROPOSAL_TEMPLATES.map((t) => ({
  id: t.id,
  label: t.label,
  group: t.group,
  description: t.description,
  anchors: { ...t.anchors },
  glass: { ...t.glass },
  system: { ...t.system },
}))

/** Shipped presets + palette proposal templates (docs/PALETTE_PROPOSALS.md). */
export const THEME_PRESETS: ThemePreset[] = [...THEME_SHIPPED_PRESETS, ...proposalPresets]

export function matchThemePreset(
  anchors: ThemeAnchors,
  glass: ThemeGlassConfig,
  system: ThemeSystemColors,
): ThemePreset | null {
  for (const preset of THEME_PRESETS) {
    if (
      JSON.stringify(preset.anchors) === JSON.stringify(anchors) &&
      JSON.stringify(preset.glass) === JSON.stringify(glass) &&
      JSON.stringify(preset.system) === JSON.stringify(system)
    ) {
      return preset
    }
  }
  return null
}

export function themePresetById(id: string): ThemePreset | undefined {
  return THEME_PRESETS.find((p) => p.id === id)
}
