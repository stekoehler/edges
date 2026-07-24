/** Palette proposals — anchor templates from docs/PALETTE_PROPOSALS.md */

import type { ThemeAnchors, ThemeGlassConfig, ThemeSystemColors } from './types'
import defaultInput from './anchors.default.json'
import type { ThemeInput } from './types'

const shipped = defaultInput as ThemeInput

const defaultGlass = (): ThemeGlassConfig => ({ ...shipped.glass })
const defaultSystem = (): ThemeSystemColors => ({
  warn: shipped.status.warn,
  success: shipped.status.successText,
  error: shipped.status.error,
  info: shipped.status.info,
})

export type PaletteProposalGroup = 'faithful' | 'adventurous'

export interface PaletteProposalTemplate {
  id: string
  label: string
  group: PaletteProposalGroup
  description: string
  anchors: ThemeAnchors
  glass: ThemeGlassConfig
  system: ThemeSystemColors
}

/** Ready-to-apply presets — system + glass stay at shipped Ice defaults unless noted. */
export const PALETTE_PROPOSAL_TEMPLATES: PaletteProposalTemplate[] = [
  {
    id: 'glacier',
    label: 'Glacier',
    group: 'faithful',
    description: 'Cool blue-white; custom teal-blue chrome separates from greener elements.',
    anchors: {
      surface: '#f5fafb',
      ink: '#243b4f',
      slate: '#5f6b76',
      elements: '#2f7fb0',
      path: '#12b6a6',
      annotations: '#c95a49',
      tint: '#7aa6cf',
      chrome: '#2b6ca8',
    },
    glass: defaultGlass(),
    system: defaultSystem(),
  },
  {
    id: 'aurora',
    label: 'Aurora',
    group: 'faithful',
    description: 'Sea-green path/elements; aquatic teal chrome.',
    anchors: {
      surface: '#f4f9fa',
      ink: '#233d4a',
      slate: '#5c6a70',
      elements: '#3a92a8',
      path: '#1fb58e',
      annotations: '#cc5f52',
      tint: '#79b0c4',
      chrome: '#2e8f9c',
    },
    glass: defaultGlass(),
    system: defaultSystem(),
  },
  {
    id: 'dusk-ice',
    label: 'Dusk Ice',
    group: 'faithful',
    description: 'Evening-cool surface; periwinkle chrome vs bluer elements.',
    anchors: {
      surface: '#eef4f8',
      ink: '#293c52',
      slate: '#5a6672',
      elements: '#4a7fc0',
      path: '#22a8b0',
      annotations: '#c85a55',
      tint: '#8098c0',
      chrome: '#4666a8',
    },
    glass: defaultGlass(),
    system: defaultSystem(),
  },
  {
    id: 'sencha',
    label: 'Sencha',
    group: 'adventurous',
    description: 'Warm paper; olive elements and forest chrome; teal path counterpoint.',
    anchors: {
      surface: '#f7f6f0',
      ink: '#33402e',
      slate: '#67685c',
      elements: '#7a8a3a',
      path: '#22a58a',
      annotations: '#cf6a3c',
      tint: '#a8b184',
      chrome: '#5e7d3f',
    },
    glass: defaultGlass(),
    system: defaultSystem(),
  },
  {
    id: 'wine',
    label: 'Wine',
    group: 'adventurous',
    description: 'Plum elements and wine chrome; teal path keeps cool counterpoint.',
    anchors: {
      surface: '#f8f4f4',
      ink: '#3d2c32',
      slate: '#6e6066',
      elements: '#9a5a7a',
      path: '#3a9e8f',
      annotations: '#c94a55',
      tint: '#b892a4',
      chrome: '#8a4f6e',
    },
    glass: defaultGlass(),
    system: defaultSystem(),
  },
  {
    id: 'nocturne',
    label: 'Nocturne',
    group: 'adventurous',
    description: 'Indigo elements and chrome; blue-hour cool paper.',
    anchors: {
      surface: '#f3f4f7',
      ink: '#2b2f42',
      slate: '#585c6a',
      elements: '#5a5fb0',
      path: '#2fa4a0',
      annotations: '#cf5a6a',
      tint: '#8f92c0',
      chrome: '#4b4fa0',
    },
    glass: defaultGlass(),
    system: defaultSystem(),
  },
]

export function paletteProposalById(id: string): PaletteProposalTemplate | undefined {
  return PALETTE_PROPOSAL_TEMPLATES.find((p) => p.id === id)
}
