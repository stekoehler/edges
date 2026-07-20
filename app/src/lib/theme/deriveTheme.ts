import type {
  AnnotationFamily,
  BladeFamily,
  ThemeAnchors,
  ThemeGlass,
  ThemeGlassConfig,
  ThemeInk,
  ThemeInput,
  ThemeRink,
  ThemeSemantics,
  ThemeSurfaces,
} from './types'
import { gradateOklch, mixOklch } from './oklch'

export interface DerivedThemeSpec {
  palette: Record<string, string>
  surfaces: ThemeSurfaces
  ink: ThemeInk
  semantics: ThemeSemantics
  rink: ThemeRink
  glass: ThemeGlass
  progressFills: string[]
  laneColors: Record<string, string>
  blade: BladeFamily
  annotations: AnnotationFamily
}

/** Blade family — path picker; same hue, L/C gradation only. */
export function deriveBladeFamily(path: string): BladeFamily {
  return {
    path,
    depth: gradateOklch(path, { l: -0.39, c: -0.07 }),
    movement: gradateOklch(path, { l: 0.06, c: -0.025 }),
    stepsLane: gradateOklch(path, { l: -0.1, c: 0.035 }),
    theatricalLane: gradateOklch(path, { l: -0.055, c: -0.008 }),
  }
}

/** Annotation family — same hue, L/C gradation only (chapters = dark burgundy, not purple). */
export function deriveAnnotationFamily(annotations: string): AnnotationFamily {
  return {
    annotations,
    notesLane: gradateOklch(annotations, { l: 0.055, c: 0.018 }),
    chaptersLane: gradateOklch(annotations, { l: -0.14, c: -0.04 }),
    ember: annotations,
  }
}

/** Frost ladder: ice+slate base with optional UI tint kiss (studio chrome meta). */
export function derivePalette(anchors: ThemeAnchors): Record<string, string> {
  const iceTint = mixOklch(anchors.surface, anchors.slate, 0.12)
  const frostNeutralLight = mixOklch(anchors.surface, iceTint, 0.45)
  const frostNeutralMid = mixOklch(iceTint, mixOklch(anchors.surface, anchors.slate, 0.22), 0.5)
  const frostNeutralDeep = mixOklch(iceTint, frostNeutralMid, 0.55)
  const frostTintLight = mixOklch(anchors.surface, anchors.tint, 0.28)
  const frostTintDeep = mixOklch(iceTint, mixOklch(anchors.surface, anchors.tint, 0.2), 0.42)
  return {
    '100': anchors.surface,
    '200': mixOklch(frostNeutralLight, frostTintLight, 0.42),
    '300': mixOklch(frostNeutralDeep, frostTintDeep, 0.4),
    '400': anchors.elements,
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

export function deriveSemantics(anchors: ThemeAnchors, blade: BladeFamily, ann: AnnotationFamily): ThemeSemantics {
  return {
    jump: anchors.elements,
    spin: anchors.slate,
    step: blade.movement,
    ember: ann.ember,
  }
}

/** Timeline lane label colors from anchors + derived families. */
export function deriveLaneColors(
  anchors: ThemeAnchors,
  blade: BladeFamily,
  ann: AnnotationFamily,
): Record<string, string> {
  return {
    ruler: mixOklch(anchors.ink, anchors.slate, 0.52),
    laneElements: anchors.elements,
    steps: blade.stepsLane,
    musicGray: mixOklch(anchors.ink, anchors.slate, 0.36),
    laneNotes: ann.notesLane,
    theatrical: blade.theatricalLane,
    chapters: ann.chaptersLane,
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
  const annRgb = hexTriplet(anchors.annotations)
  const elementsRgb = hexTriplet(anchors.elements)
  return {
    boards: palette['300'],
    center: `rgba(${annRgb}, 0.55)`,
    quarter: `rgba(${elementsRgb}, 0.5)`,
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
  return anchors.chrome
}

export function deriveThemeSpec(anchors: ThemeAnchors, glassConfig: ThemeGlassConfig): DerivedThemeSpec {
  const blade = deriveBladeFamily(anchors.path)
  const annotations = deriveAnnotationFamily(anchors.annotations)
  const palette = derivePalette(anchors)
  const surfaces = deriveSurfaces(palette)
  const ink = deriveInk(anchors)
  const semantics = deriveSemantics(anchors, blade, annotations)
  const laneColors = deriveLaneColors(anchors, blade, annotations)
  const progressFills = deriveProgressFills(palette, ink, semantics, laneColors)
  const rink = deriveRink(palette, anchors)
  const glass = deriveGlass(glassConfig, surfaces.frost)
  return { palette, surfaces, ink, semantics, rink, glass, progressFills, laneColors, blade, annotations }
}
