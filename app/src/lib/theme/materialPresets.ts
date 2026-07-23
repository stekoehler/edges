/** Dev-tier material preset bundles. */

import { defaultMaterial, type Material } from './material'

export interface MaterialPreset {
  id: string
  label: string
  description?: string
  material: Material
}

export const MATERIAL_PRESETS: MaterialPreset[] = [
  {
    id: 'default',
    label: 'Frosted glass',
    description: 'Shipped Ice glass — parity baseline.',
    material: defaultMaterial(),
  },
  {
    id: 'liquidMetal',
    label: 'Liquid metal',
    description: 'Compressed chroma sweep, specular rim, grain (dev).',
    material: {
      ...defaultMaterial(),
      gradient: {
        kind: 'metalSweep',
        deltaL: 0.4,
        chroma: 0.035,
        hueLock: 4,
        darkBand: { at: 0.55, depth: 0.12 },
        stops: 7,
      },
      specular: { strength: 0.85, hardness: 0.92 },
      edgeRim: { strength: 0.7, side: 'far' },
      grain: { strength: 0.06, scale: 1 },
      pointer: { influence: 0, axis: 'angle' },
      enabledOn: ['chrome', 'pane', 'paneHeader', 'overlay'],
    },
  },
  {
    id: 'iridescent',
    label: 'Iridescent',
    description: 'Sheen on glass + accents — pair with a chroma theme (Ice, Frost, …).',
    material: {
      ...defaultMaterial(),
      gradient: {
        kind: 'iridescent',
        deltaL: 0.08,
        deltaH: 90,
        chromaPeak: 0.18,
        fresnelBias: 0.6,
        stops: 6,
      },
      pointer: { influence: 0.35, axis: 'hue' },
      ambient: { speed: 0.02, amplitude: 15 },
      grain: { strength: 0.02, scale: 1 },
      enabledOn: ['chrome', 'pane', 'paneHeader', 'overlay', 'accent'],
    },
  },
  {
    id: 'smokedGlass',
    label: 'Smoked glass (light)',
    description: 'Neutral grey frost — 4px blur, no pane fill (dev).',
    material: {
      ...defaultMaterial(),
      paneBg: 0,
      paneHeader: 0,
      blur: 4,
      saturation: 1,
      veilStrength: 0.12,
      gradient: { kind: 'none' },
      specular: { strength: 0, hardness: 0 },
      edgeRim: { strength: 0.18, side: 'far' },
      grain: { strength: 0, scale: 1 },
      pointer: { influence: 0, axis: 'angle' },
      ambient: { speed: 0, amplitude: 0 },
    },
  },
]

export function materialPresetById(id: string): MaterialPreset | undefined {
  return MATERIAL_PRESETS.find((p) => p.id === id)
}

export function defaultMaterialPreset(): MaterialPreset {
  return MATERIAL_PRESETS[0]
}
