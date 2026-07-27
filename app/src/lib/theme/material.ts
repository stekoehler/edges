/** Material layer — pane glass, elevation, radius, grain, gradients (Studio chrome). */

import defaultInput from './anchors.default.json'
import type {
  ChromaDerive,
  ElevationStyle,
  ThemeDeriveConfig,
  ThemeGlassConfig,
  ThemeInput,
  ThemeMode,
} from './types'
import { DEFAULT_CHROMA_DERIVE } from './types'

export type MaterialClass =
  | 'chrome'
  | 'pane'
  | 'paneHeader'
  | 'overlay'
  | 'control'
  | 'accent'
  | 'rinkField'
  | 'data'

export type GradientKind = 'none' | 'metalSweep' | 'iridescent' | 'liquidGlass'

export interface GradientSpec {
  kind: GradientKind
  deltaL?: number
  chroma?: number
  hueLock?: number
  darkBand?: { at: number; depth: number }
  stops?: number
  deltaH?: number
  chromaPeak?: number
  fresnelBias?: number
}

export type PaneBorderKind = 'solid' | 'glass'

export interface PaneSpec {
  kind: PaneBorderKind
}

export interface MaterialRadius {
  /** Coach-facing window corners — floating panes, HUD, modal shells. */
  window: number
  /** Form control corners — buttons, inputs, chips. */
  control: number
}

export interface Material {
  paneBg: number
  paneHeader: number
  border: number
  edge: number
  highlight: number
  blur: number
  saturation: number
  veil?: number
  faint?: number
  insetHighlight?: number
  veilStrength: number
  elevationStyle: ElevationStyle
  glowStrength: number
  radius: MaterialRadius
  specular: { strength: number; hardness: number }
  gradient: GradientSpec
  pane: PaneSpec
  edgeRim: { strength: number; side: 'far' | 'near' }
  grain: { strength: number; scale: number }
  pointer: { influence: number; axis: 'hue' | 'angle' | 'position' }
  ambient: { speed: number; amplitude: number }
  enabledOn: MaterialClass[]
}

export const DEFAULT_MATERIAL_RADIUS: MaterialRadius = { window: 20, control: 12 }

/** Overlay menus/popovers track window corners but stay tighter for spatial economy. */
export const OVERLAY_RADIUS_RATIO = 0.6

/** Overlay blur matches pane blur 1:1 with a minimum (popout parity). */
export const OVERLAY_BLUR_MIN_PX = 4

/** Settings shell only — large modal over busy rink; does not raise global overlay floor. */
export const SETTINGS_SHELL_BLUR_MIN_PX = 12

/** Overlay scrim — modest lift over pane; blur carries legibility on busy surfaces. */
export const OVERLAY_BG_OPACITY_MULTIPLIER = 1.12
export const OVERLAY_BG_OPACITY_ADD = 0.08
/** When pane glass is nearly clear, a light floor keeps labels readable. */
export const OVERLAY_BG_READABILITY_FLOOR = 0.18
/** Dropdown menus stack on timeline chrome. */
export const OVERLAY_BG_OPACITY_DROPDOWN_ADD = 0.05

export const ALL_MATERIAL_CLASSES: MaterialClass[] = [
  'chrome',
  'pane',
  'paneHeader',
  'overlay',
  'control',
  'accent',
  'rinkField',
  'data',
]

export const DEFAULT_ENABLED_ON: MaterialClass[] = [
  'chrome',
  'pane',
  'paneHeader',
  'overlay',
  'control',
  'accent',
  'rinkField',
]

const shipped = defaultInput as ThemeInput

/** Locked dark material chrome — border unlinked from light preset values. */
export const DEFAULT_MATERIAL_DARK: Pick<Material, 'border' | 'edge' | 'highlight'> = {
  border: 0,
  edge: 0,
  highlight: 0,
}

export function defaultMaterial(): Material {
  return materialFromLegacy(shipped.glass, {
    veilStrength: 0.12,
    elevationStyle: 'auto',
    glowStrength: 0,
  })
}

export function materialFromLegacy(
  glass: ThemeGlassConfig,
  derive: Pick<ThemeDeriveConfig, 'veilStrength' | 'elevationStyle' | 'glowStrength'>,
): Material {
  return {
    paneBg: glass.paneBg,
    paneHeader: glass.paneHeader,
    border: glass.border,
    edge: glass.edge,
    highlight: glass.highlight,
    blur: glass.blur,
    saturation: glass.saturation,
    veil: glass.veil,
    faint: glass.faint,
    insetHighlight: glass.insetHighlight,
    veilStrength: derive.veilStrength,
    elevationStyle: derive.elevationStyle,
    glowStrength: derive.glowStrength,
    radius: { ...DEFAULT_MATERIAL_RADIUS },
    specular: { strength: 0, hardness: 0 },
    gradient: { kind: 'none' },
    pane: { kind: 'solid' },
    edgeRim: { strength: 0, side: 'far' },
    grain: { strength: 0, scale: 1 },
    pointer: { influence: 0, axis: 'angle' },
    ambient: { speed: 0, amplitude: 0 },
    enabledOn: [...DEFAULT_ENABLED_ON],
  }
}

export function glassConfigFromMaterial(m: Material): ThemeGlassConfig {
  return {
    paneBg: m.paneBg,
    paneHeader: m.paneHeader,
    border: m.border,
    edge: m.edge,
    highlight: m.highlight,
    blur: m.blur,
    saturation: m.saturation,
    veil: m.veil,
    faint: m.faint,
    insetHighlight: m.insetHighlight,
  }
}

export function deriveConfigFromMaterial(
  material: Material,
  chromaDerive: ChromaDerive,
): ThemeDeriveConfig {
  return {
    iceDepth: chromaDerive.iceDepth,
    rinkGlowStrength: chromaDerive.rinkGlowStrength,
    veilStrength: material.veilStrength,
    elevationStyle: material.elevationStyle,
    glowStrength: material.glowStrength,
  }
}

export function chromaDeriveFromLegacy(derive: ThemeDeriveConfig): ChromaDerive {
  return {
    iceDepth: derive.iceDepth,
    rinkGlowStrength: derive.rinkGlowStrength ?? DEFAULT_CHROMA_DERIVE.rinkGlowStrength,
  }
}

export function materialForMode(material: Material, mode: ThemeMode): Material {
  if (mode === 'light') return { ...material }
  return { ...material, ...DEFAULT_MATERIAL_DARK }
}

const MATERIAL_GLASS_KEYS: (keyof ThemeGlassConfig)[] = [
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

const MATERIAL_TUNING_KEYS: (keyof Pick<
  Material,
  'veilStrength' | 'elevationStyle' | 'glowStrength'
>)[] = ['veilStrength', 'elevationStyle', 'glowStrength']

export function materialEqual(a: Material, b: Material): boolean {
  for (const k of MATERIAL_GLASS_KEYS) {
    const av = a[k]
    const bv = b[k]
    if (av === undefined && bv === undefined) continue
    if (av !== bv) return false
  }
  for (const k of MATERIAL_TUNING_KEYS) {
    if (a[k] !== b[k]) return false
  }
  if (a.radius.window !== b.radius.window || a.radius.control !== b.radius.control) return false
  if (a.pane.kind !== b.pane.kind) return false
  if (a.gradient.kind !== b.gradient.kind) return false
  return true
}

/** @deprecated use materialEqual */
export function glassEqual(a: ThemeGlassConfig, b: ThemeGlassConfig): boolean {
  return MATERIAL_GLASS_KEYS.every((k) => {
    const av = a[k]
    const bv = b[k]
    if (av === undefined && bv === undefined) return true
    return av === bv
  })
}

export function resolveThemeMaterial(input: ThemeInput): {
  material: Material
  chromaDerive: ChromaDerive
} {
  const mode = input.mode ?? 'light'
  if (input.material) {
    const chromaDerive = input.chromaDerive ?? {
      iceDepth: input.derive?.iceDepth ?? 0,
      rinkGlowStrength: input.derive?.rinkGlowStrength ?? DEFAULT_CHROMA_DERIVE.rinkGlowStrength,
    }
    return { material: input.material, chromaDerive }
  }
  const derive: ThemeDeriveConfig = {
    veilStrength: 0.12,
    iceDepth: 0,
    rinkGlowStrength: DEFAULT_CHROMA_DERIVE.rinkGlowStrength,
    elevationStyle: 'auto',
    glowStrength: 0,
    ...input.derive,
  }
  if (mode === 'dark') {
    derive.veilStrength = input.derive?.veilStrength ?? 0.3
  }
  return {
    material: materialFromLegacy(input.glass, derive),
    chromaDerive: chromaDeriveFromLegacy(derive),
  }
}
