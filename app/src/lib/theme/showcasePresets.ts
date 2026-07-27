/** Chroma + material bundles tuned for glass, metal, and iridescent effects. */

import defaultInput from './anchors.default.json'
import {
  defaultMaterial,
  glassConfigFromMaterial,
  type Material,
} from './material'
import type { ChromaDerive, ThemeAnchors, ThemeInput, ThemeSystemColors } from './types'
import type { ThemePreset, ThemeCatalogTier } from './themePresets'
import type { ThemeMode } from './types'

const shipped = defaultInput as ThemeInput

const defaultSystem = (): ThemeSystemColors => ({
  warn: shipped.status.warn,
  success: shipped.status.successText,
  error: shipped.status.error,
  info: shipped.status.info,
})

function bundle(overrides: Partial<Material> & Pick<Material, 'gradient'>): Material {
  const base = defaultMaterial()
  return {
    ...base,
    ...overrides,
    radius: { ...base.radius, ...overrides.radius },
    specular: { ...base.specular, ...overrides.specular },
    edgeRim: { ...base.edgeRim, ...overrides.edgeRim },
    grain: { ...base.grain, ...overrides.grain },
    pointer: { ...base.pointer, ...overrides.pointer },
    ambient: { ...base.ambient, ...overrides.ambient },
    gradient: overrides.gradient,
    pane: { ...base.pane, ...(overrides.pane ?? {}) },
    enabledOn: overrides.enabledOn ?? [
      'chrome',
      'pane',
      'paneHeader',
      'overlay',
      'accent',
    ],
  }
}

function showcasePreset(
  id: string,
  label: string,
  description: string,
  tier: ThemeCatalogTier,
  modes: ThemeMode[],
  anchors: ThemeAnchors,
  darkAnchors: ThemeAnchors,
  materialBundle: Material,
  opts?: {
    materialId?: string
    chromaDerive?: Partial<ChromaDerive>
    darkChromaDerive?: Partial<ChromaDerive>
    darkMaterialBundle?: Material
    system?: ThemeSystemColors
    darkSystem?: ThemeSystemColors
  },
): ThemePreset {
  return {
    id,
    label,
    tier,
    modes,
    group: 'showcase',
    description,
    anchors,
    darkAnchors,
    glass: glassConfigFromMaterial(materialBundle),
    system: opts?.system ?? defaultSystem(),
    darkSystem: opts?.darkSystem,
    materialBundle,
    darkMaterialBundle: opts?.darkMaterialBundle,
    materialId: opts?.materialId,
    chromaDerive: opts?.chromaDerive,
    darkChromaDerive: opts?.darkChromaDerive,
  }
}

const prismMaterial = bundle({
  paneBg: 0.05,
  paneHeader: 0.11,
  blur: 8,
  saturation: 1.38,
  veilStrength: 0.1,
  pane: { kind: 'glass' },
  gradient: {
    kind: 'iridescent',
    deltaL: 0.1,
    deltaH: 100,
    chromaPeak: 0.26,
    fresnelBias: 0.64,
    stops: 6,
  },
  grain: { strength: 0.015, scale: 1 },
  pointer: { influence: 0.88, axis: 'position' },
  ambient: { speed: 0, amplitude: 0 },
})

const quicksilverMaterial = bundle({
  paneBg: 0.05,
  paneHeader: 0.1,
  blur: 1,
  saturation: 1,
  veilStrength: 0.04,
  gradient: {
    kind: 'metalSweep',
    deltaL: 0.45,
    chroma: 0.04,
    hueLock: 6,
    darkBand: { at: 0.5, depth: 0.11 },
    stops: 4,
  },
  specular: { strength: 0.72, hardness: 0.48 },
  edgeRim: { strength: 0.52, side: 'far' },
  grain: { strength: 0.018, scale: 1 },
  pointer: { influence: 0.92, axis: 'position' },
  ambient: { speed: 0, amplitude: 0 },
  enabledOn: ['chrome', 'pane', 'paneHeader', 'overlay'],
})

const copperlightMaterial = bundle({
  paneBg: 0.05,
  paneHeader: 0.12,
  blur: 11,
  saturation: 1.45,
  gradient: {
    kind: 'iridescent',
    deltaL: 0.09,
    deltaH: 55,
    chromaPeak: 0.21,
    fresnelBias: 0.52,
    stops: 5,
  },
  grain: { strength: 0.03, scale: 1 },
  pointer: { influence: 0.28, axis: 'hue' },
  ambient: { speed: 0.016, amplitude: 12 },
})

const deepwaterMaterial = bundle({
  paneBg: 0.07,
  paneHeader: 0.16,
  blur: 12,
  saturation: 1.35,
  veilStrength: 0.14,
  glowStrength: 0.22,
  elevationStyle: 'auto',
  gradient: {
    kind: 'metalSweep',
    deltaL: 0.38,
    chroma: 0.055,
    hueLock: 8,
    darkBand: { at: 0.48, depth: 0.16 },
    stops: 7,
  },
  specular: { strength: 0.82, hardness: 0.88 },
  edgeRim: { strength: 0.65, side: 'far' },
  grain: { strength: 0.05, scale: 1 },
  pointer: { influence: 0.22, axis: 'angle' },
  ambient: { speed: 0.012, amplitude: 8 },
})

const lumeslateMaterial = bundle({
  paneBg: 0.03,
  paneHeader: 0.08,
  blur: 9,
  saturation: 1.38,
  gradient: {
    kind: 'iridescent',
    deltaL: 0.06,
    deltaH: 75,
    chromaPeak: 0.14,
    fresnelBias: 0.48,
    stops: 5,
  },
  grain: { strength: 0.015, scale: 1 },
  pointer: { influence: 0.2, axis: 'hue' },
  ambient: { speed: 0.014, amplitude: 10 },
})

const glassLightMaterial = bundle({
  // LOCKED — Glass light shipping bundle; update liquid-glass-test.ts hashes on change.
  paneBg: 0,
  paneHeader: 0,
  blur: 4,
  saturation: 2,
  border: 0,
  edge: 0.05,
  highlight: 0.48,
  veilStrength: 0.09,
  gradient: { kind: 'liquidGlass' },
  pane: { kind: 'glass' },
  specular: { strength: 0.42, hardness: 0.52 },
  edgeRim: { strength: 0.52, side: 'near' },
  elevationStyle: 'glow',
  glowStrength: 0,
  grain: { strength: 0, scale: 1 },
  pointer: { influence: 0, axis: 'angle' },
  ambient: { speed: 0, amplitude: 0 },
})

const smokedGlassMaterial = bundle({
  // LOCKED — Smoked Glass dark shipping bundle; update liquid-glass-test.ts hashes on change.
  paneBg: 0.055,
  paneHeader: 0.058,
  blur: 20,
  saturation: 1.62,
  border: 0,
  edge: 0.04,
  highlight: 0.38,
  veilStrength: 0.08,
  glowStrength: 0,
  elevationStyle: 'auto',
  gradient: { kind: 'liquidGlass' },
  specular: { strength: 0.38, hardness: 0.48 },
  edgeRim: { strength: 0.32, side: 'near' },
  grain: { strength: 0.008, scale: 1 },
  pointer: { influence: 0, axis: 'angle' },
  ambient: { speed: 0, amplitude: 0 },
})

export const SHOWCASE_THEME_PRESETS: ThemePreset[] = [
  showcasePreset(
    'prism',
    'Prism',
    'Violet chrome + spectral glass — static iridescent sheen (light-first); calm in dark.',
    'shipping',
    ['light', 'dark'],
    {
      surface: '#f4f4f6',
      ink: '#2a2840',
      slate: '#68667a',
      elements: '#00a8d4',
      path: '#00c9b8',
      annotations: '#e85d4a',
      tint: '#8090a8',
      chrome: '#6e5ce6',
    },
    {
      surface: '#16141f',
      ink: '#ebe8f5',
      slate: '#8a88a0',
      elements: '#40c8e8',
      path: '#28d0c0',
      annotations: '#f08070',
      tint: '#5a5080',
      chrome: '#8b7cf0',
    },
    prismMaterial,
    { materialId: 'iridescent', chromaDerive: { iceDepth: 0.5 } },
  ),
  showcasePreset(
    'quicksilver',
    'Quicksilver',
    'Steel monochrome + pointer-tracked header glint — liquid metal panes (dark).',
    'shipping',
    ['dark'],
    {
      surface: '#eef2f5',
      ink: '#2a343c',
      slate: '#5c6870',
      elements: '#4a8098',
      path: '#3a9e95',
      annotations: '#c06058',
      tint: '#8a98a4',
      chrome: '#5a7080',
    },
    {
      surface: '#14181c',
      ink: '#e8ecef',
      slate: '#7a8890',
      elements: '#6a98b0',
      path: '#48b0a8',
      annotations: '#d87870',
      tint: '#4a5860',
      chrome: '#7a90a0',
    },
    quicksilverMaterial,
    { materialId: 'liquidMetal', chromaDerive: { iceDepth: 0.35 } },
  ),
  showcasePreset(
    'copperlight',
    'Copperlight',
    'Rose-gold chrome + warm iridescent drift — teal blade keeps the rink legible.',
    'archived',
    ['light', 'dark'],
    {
      surface: '#faf6f2',
      ink: '#3a3028',
      slate: '#746860',
      elements: '#8a7a4a',
      path: '#1a9e8a',
      annotations: '#d05040',
      tint: '#c8a088',
      chrome: '#b87a5a',
    },
    {
      surface: '#1c1614',
      ink: '#f5ebe6',
      slate: '#8a7870',
      elements: '#b0a060',
      path: '#30b8a0',
      annotations: '#e87860',
      tint: '#6a5048',
      chrome: '#d49070',
    },
    copperlightMaterial,
    { materialId: 'iridescent', chromaDerive: { iceDepth: 0.45 } },
  ),
  showcasePreset(
    'deepwater',
    'Deepwater',
    'Jewel teal chrome + specular metal band — glow elevation in dark mode.',
    'archived',
    ['light', 'dark'],
    {
      surface: '#f0f8f8',
      ink: '#1a3438',
      slate: '#5a7074',
      elements: '#2a8a98',
      path: '#18a8a0',
      annotations: '#c85850',
      tint: '#68a8a8',
      chrome: '#0d6e6e',
    },
    {
      surface: '#0e1a1c',
      ink: '#e0f0f2',
      slate: '#6a888c',
      elements: '#40b0c0',
      path: '#28c0b0',
      annotations: '#e07068',
      tint: '#2a5858',
      chrome: '#28a8a8',
    },
    deepwaterMaterial,
    {
      materialId: 'liquidMetal',
      chromaDerive: { iceDepth: 0.55 },
      system: { ...defaultSystem(), warn: '#c06020', success: '#2d8a5a' },
    },
  ),
  showcasePreset(
    'lumeslate',
    'Lume Slate',
    'Cool gray chrome + whisper iridescent — subtle sheen without rainbow overload.',
    'shipping',
    ['light'],
    {
      surface: '#f4f6f8',
      ink: '#2c3440',
      slate: '#5a6470',
      elements: '#5a88b0',
      path: '#42a898',
      annotations: '#c06058',
      tint: '#8a98a8',
      chrome: '#6a7a8a',
    },
    {
      surface: '#181a1e',
      ink: '#e8eaee',
      slate: '#788898',
      elements: '#6a98c0',
      path: '#50b0a0',
      annotations: '#d87870',
      tint: '#4a5868',
      chrome: '#8a98a8',
    },
    lumeslateMaterial,
    { materialId: 'iridescent', chromaDerive: { iceDepth: 0.4 } },
  ),
  showcasePreset(
    'glass',
    'Glass',
    'Liquid glass — prismatic frost + vibrancy lens (light).',
    'shipping',
    ['light'],
    {
      surface: '#f2f2f4',
      ink: '#1d1d1f',
      slate: '#86868b',
      elements: '#5a7a98',
      path: '#3d9e95',
      annotations: '#c45c4a',
      tint: '#aeaeb2',
      chrome: '#636366',
    },
    {
      surface: '#f2f2f4',
      ink: '#1d1d1f',
      slate: '#86868b',
      elements: '#5a7a98',
      path: '#3d9e95',
      annotations: '#c45c4a',
      tint: '#aeaeb2',
      chrome: '#636366',
    },
    glassLightMaterial,
    { chromaDerive: { iceDepth: 1, rinkGlowStrength: 0 } },
  ),
  showcasePreset(
    'smoked-glass',
    'Smoked Glass',
    'Liquid glass — smoked vibrancy blur + pane depth (dark).',
    'shipping',
    ['dark'],
    {
      surface: '#f2f2f4',
      ink: '#1d1d1f',
      slate: '#86868b',
      elements: '#5a7a98',
      path: '#3d9e95',
      annotations: '#c45c4a',
      tint: '#aeaeb2',
      chrome: '#636366',
    },
    {
      surface: '#1c1c1e',
      ink: '#f5f5f7',
      slate: '#98989d',
      elements: '#6a9ec8',
      path: '#4db6ac',
      annotations: '#e07a6a',
      tint: '#48484a',
      chrome: '#aeaeb2',
    },
    smokedGlassMaterial,
    {
      chromaDerive: { iceDepth: 0.35, rinkGlowStrength: 0 },
    },
  ),
]
