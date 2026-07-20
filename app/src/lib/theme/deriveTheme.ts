import type {
  ThemeAnchors,
  ThemeGlass,
  ThemeGlassConfig,
  ThemeInk,
  ThemeInput,
  ThemeRink,
  ThemeSemantics,
  ThemeSurfaces,
} from './types'
import { adjustOklch, mixOklch } from './oklch'

export interface DerivedThemeSpec {
  palette: Record<string, string>
  surfaces: ThemeSurfaces
  ink: ThemeInk
  semantics: ThemeSemantics
  rink: ThemeRink
  glass: ThemeGlass
  progressFills: string[]
  laneColors: Record<string, string>
}

function paletteCoolFrost(anchors: ThemeAnchors): Pick<Record<string, string>, '200' | '300'> {
  return {
    '200': mixOklch(anchors.surface, anchors.accent, 0.36),
    '300': mixOklch(anchors.surface, anchors.accent, 0.58),
  }
}

function paletteNeutralFrost(anchors: ThemeAnchors): Pick<Record<string, string>, '200' | '300'> {
  const iceTint = mixOklch(anchors.surface, anchors.slate, 0.12)
  const frostMid = mixOklch(iceTint, mixOklch(anchors.surface, anchors.accent, 0.28), 0.38)
  return {
    '200': mixOklch(anchors.surface, iceTint, 0.5),
    '300': mixOklch(iceTint, frostMid, 0.55),
  }
}

/** Frost ladder: midpoint between slate-neutral and accent-cool paths. */
export function derivePalette(anchors: ThemeAnchors): Record<string, string> {
  const cool = paletteCoolFrost(anchors)
  const neut = paletteNeutralFrost(anchors)
  return {
    '100': anchors.surface,
    '200': mixOklch(neut['200'], cool['200'], 0.5),
    '300': mixOklch(neut['300'], cool['300'], 0.5),
    '400': anchors.accent,
  }
}

export function deriveSurfaces(palette: Record<string, string>): ThemeSurfaces {
  return {
    canvasVoid: palette['200'],
    ice: palette['100'],
    iceSurface: mixOklch(palette['100'], palette['200'], 0.42),
    iceDeep: palette['200'],
    iceShadow: palette['300'],
    frost: palette['300'],
  }
}

export function deriveInk(anchors: ThemeAnchors): ThemeInk {
  return {
    primary: anchors.ink,
    blade: anchors.ink,
    edge: mixOklch(anchors.ink, anchors.slate, 0.34),
  }
}

export function deriveSemantics(anchors: ThemeAnchors): ThemeSemantics {
  return {
    jump: anchors.accent,
    spin: anchors.slate,
    step: anchors.movement,
    ember: anchors.warm,
  }
}

/** Timeline lane label colors from anchors. */
export function deriveLaneColors(anchors: ThemeAnchors): Record<string, string> {
  return {
    ruler: mixOklch(anchors.ink, anchors.slate, 0.52),
    laneElements: adjustOklch(anchors.accent, { l: -0.05, c: 0.028, h: -14 }),
    steps: adjustOklch(anchors.movement, { l: -0.07, c: 0.045, h: 6 }),
    musicGray: mixOklch(anchors.ink, anchors.slate, 0.36),
    laneNotes: adjustOklch(anchors.warm, { l: 0.055, c: 0.018 }),
    theatrical: adjustOklch(anchors.teal, { l: -0.055, c: -0.008 }),
    chapters: anchors.chapters,
  }
}

export function deriveProgressFills(
  palette: Record<string, string>,
  ink: ThemeInk,
  semantics: ThemeSemantics,
  laneColors: Record<string, string>,
): string[] {
  return [
    mixOklch(palette['100'], palette['200'], 0.35),
    palette['200'],
    palette['300'],
    mixOklch(palette['300'], palette['400'], 0.48),
    palette['400'],
    semantics.spin,
    laneColors.ruler,
    ink.primary,
  ]
}

export function deriveRink(
  palette: Record<string, string>,
  anchors: ThemeAnchors,
): ThemeRink {
  const warmRgb = hexTriplet(anchors.warm)
  const accentRgb = hexTriplet(anchors.accent)
  return {
    boards: palette['300'],
    center: `rgba(${warmRgb}, 0.55)`,
    quarter: `rgba(${accentRgb}, 0.5)`,
  }
}

function roundAlpha(n: number): number {
  return Math.round(n * 1000) / 1000
}

/** Build pane glass rgba from opacity config + frost tint. */
export function deriveGlass(config: ThemeGlassConfig, frostHex: string): ThemeGlass {
  const frostRgb = hexTriplet(frostHex)
  const paneBg = config.paneBg
  return {
    bg: `rgba(255, 255, 255, ${roundAlpha(paneBg)})`,
    bgHeader: `rgba(255, 255, 255, ${roundAlpha(config.paneHeader)})`,
    border: `rgba(255, 255, 255, ${roundAlpha(config.border)})`,
    edge: `rgba(${frostRgb}, ${roundAlpha(config.edge)})`,
    highlight: `rgba(255, 255, 255, ${roundAlpha(config.highlight)})`,
    veil: `rgba(255, 255, 255, ${roundAlpha(config.veil ?? paneBg + 0.02)})`,
    faint: `rgba(255, 255, 255, ${roundAlpha(config.faint ?? paneBg * 0.67)})`,
    insetHighlight: `rgba(255, 255, 255, ${roundAlpha(config.insetHighlight ?? 0.85)})`,
  }
}

function hexTriplet(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return '0, 0, 0'
  const n = parseInt(m[1], 16)
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
}

/** Resolve lane label / clip colors from anchor key. */
export function resolveLaneColor(
  anchorKey: string,
  laneColors: Record<string, string>,
  anchors: ThemeAnchors,
): string {
  if (anchorKey in laneColors) return laneColors[anchorKey]
  if (anchorKey in anchors) return anchors[anchorKey as keyof ThemeAnchors]
  return anchors.accent
}

export function deriveThemeSpec(anchors: ThemeAnchors, glassConfig: ThemeGlassConfig): DerivedThemeSpec {
  const palette = derivePalette(anchors)
  const surfaces = deriveSurfaces(palette)
  const ink = deriveInk(anchors)
  const semantics = deriveSemantics(anchors)
  const laneColors = deriveLaneColors(anchors)
  const progressFills = deriveProgressFills(palette, ink, semantics, laneColors)
  const rink = deriveRink(palette, anchors)
  const glass = deriveGlass(glassConfig, surfaces.frost)
  return { palette, surfaces, ink, semantics, rink, glass, progressFills, laneColors }
}
