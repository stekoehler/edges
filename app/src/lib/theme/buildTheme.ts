import type {
  ElevationStyle,
  ThemeInput,
  ThemeMode,
  ThemeOutput,
  TrackLaneOutput,
} from './types'
import { defaultDeriveForMode } from './types'
import { deriveThemeSpec, resolveLaneColor, type DerivedThemeSpec } from './deriveTheme'
import { scrimRgba, scrimRgbTriplet } from './scrim'
import { deriveConfigFromMaterial, resolveThemeMaterial } from './material'
import { DEFAULT_CHROMA_DERIVE } from './types'
import { emitMaterialTokens } from './emitMaterialTokens'

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

/** Build clip fill from lane color + alpha (Phase 3 may use color-mix strings). */
export function clipRgba(color: string, alpha: number): string {
  const rgb = hexToRgb(color)
  if (!rgb) return color
  const a = Math.round(alpha * 100) / 100
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a})`
}

function forestRgb(depthHex: string): string {
  const rgb = hexToRgb(depthHex)
  if (!rgb) return '1, 64, 58'
  return `${rgb.r}, ${rgb.g}, ${rgb.b}`
}

function tealRgb(tealHex: string): string {
  const rgb = hexToRgb(tealHex)
  if (!rgb) return '4, 191, 173'
  return `${rgb.r}, ${rgb.g}, ${rgb.b}`
}

function rgbTriplet(hex: string, fallback: string): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return fallback
  return `${rgb.r}, ${rgb.g}, ${rgb.b}`
}

function rgbaFromTriplet(triplet: string, alpha: number): string {
  const a = Math.round(alpha * 1000) / 1000
  return `rgba(${triplet}, ${a})`
}

function scrim(scrimHex: string, alpha: number): string {
  return scrimRgba(scrimHex, alpha)
}

function chevronDataUri(edgeHex: string): string {
  const rgb = hexToRgb(edgeHex)
  const fill = rgb
    ? `${rgb.r.toString(16).padStart(2, '0')}${rgb.g.toString(16).padStart(2, '0')}${rgb.b.toString(16).padStart(2, '0')}`
    : '6b8aab'
  return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath fill='%23${fill}' d='M1 1l4 4 4-4'/%3E%3C/svg%3E")`
}

function resolveElevationStyle(mode: ThemeMode, style: ElevationStyle): 'shadow' | 'glow' {
  if (style === 'auto') return mode === 'dark' ? 'glow' : 'shadow'
  return style
}

function buildElevationTokens(
  mode: ThemeMode,
  elevationStyle: ElevationStyle,
  inkRgb: string,
  frostRgb: string,
  accentRgb: string,
  glowStrength: number,
): Record<string, string> {
  const resolved = resolveElevationStyle(mode, elevationStyle)
  if (resolved === 'glow') {
    const g = Math.max(0, Math.min(1, glowStrength))
    const border = rgbaFromTriplet(frostRgb, 0.42)
    const borderOnly = {
      '--shadow-ink': 'none',
      '--shadow-menu-subtle': `0 0 0 1px ${border}`,
      '--shadow-ink-pane': `0 0 0 1px ${border}`,
      '--shadow-ink-pane-lift': `0 0 0 1px ${rgbaFromTriplet(frostRgb, 0.55)}`,
      '--shadow-ink-clip': `0 0 0 1px ${rgbaFromTriplet(frostRgb, 0.35)}`,
      '--shadow-panel-deep': `0 0 0 1px ${border}`,
    }
    if (g <= 0.01) return borderOnly
    const glow = rgbaFromTriplet(accentRgb, 0.11 * g)
    const glowStrong = rgbaFromTriplet(accentRgb, 0.17 * g)
    const paneBlur = Math.round(18 * g)
    const liftBlur = Math.round(24 * g)
    const deepBlur = Math.round(30 * g)
    return {
      '--shadow-ink': 'none',
      '--shadow-menu-subtle': `0 0 0 1px ${border}`,
      '--shadow-ink-pane': `0 0 0 1px ${border}, 0 0 ${paneBlur}px ${glow}`,
      '--shadow-ink-pane-lift': `0 0 0 1px ${rgbaFromTriplet(frostRgb, 0.55)}, 0 0 ${liftBlur}px ${glowStrong}`,
      '--shadow-ink-clip': `0 0 0 1px ${rgbaFromTriplet(frostRgb, 0.35)}`,
      '--shadow-panel-deep': `0 0 0 1px ${border}, 0 0 ${deepBlur}px ${glow}`,
    }
  }
  return {
    '--shadow-ink': `0 12px 32px ${rgbaFromTriplet(inkRgb, 0.18)}`,
    '--shadow-menu-subtle': `0 8px 24px ${rgbaFromTriplet('40, 70, 100', 0.12)}`,
    '--shadow-ink-pane':
      `0 24px 48px -12px ${rgbaFromTriplet(inkRgb, 0.2)}, 0 8px 16px -8px ${rgbaFromTriplet(inkRgb, 0.12)}`,
    '--shadow-ink-pane-lift':
      `0 32px 64px -14px ${rgbaFromTriplet(inkRgb, 0.26)}, 0 12px 24px -10px ${rgbaFromTriplet(inkRgb, 0.16)}`,
    '--shadow-ink-clip': `0 4px 10px ${rgbaFromTriplet(inkRgb, 0.22)}`,
    '--shadow-panel-deep': `0 12px 40px ${rgbaFromTriplet('20, 40, 60', 0.18)}`,
  }
}

/** Chrome tokens derived from frost / accent / ink / slate + palette scrim. */
function buildChromeTokens(
  surfaces: DerivedThemeSpec['surfaces'],
  anchors: ThemeInput['anchors'],
  ink: DerivedThemeSpec['ink'],
  semantics: DerivedThemeSpec['semantics'],
  glass: DerivedThemeSpec['glass'],
  derived: DerivedThemeSpec,
  mode: ThemeMode,
  elevationStyle: ElevationStyle,
  glowStrength: number,
): Record<string, string> {
  const frostRgb = rgbTriplet(surfaces.frost, '185, 215, 234')
  const accentRgb = rgbTriplet(anchors.chrome, '118, 159, 205')
  const inkRgb = rgbTriplet(ink.primary, '46, 74, 99')
  const slateRgb = rgbTriplet(semantics.spin, '100, 109, 120')
  const warmRgb = rgbTriplet(anchors.annotations, '204, 88, 74')
  const scrimHex = derived.scrimHex
  const iceRgb = rgbTriplet(surfaces.ice, '247, 251, 252')
  const s = (alpha: number) => scrim(scrimHex, alpha)

  return {
    '--frost-rgb': frostRgb,
    '--accent-rgb': accentRgb,
    '--ink-rgb': inkRgb,
    '--slate-rgb': slateRgb,
    '--warm-rgb': warmRgb,
    '--scrim-rgb': scrimRgbTriplet(scrimHex),
    '--border-frost': rgbaFromTriplet(frostRgb, 0.55),
    '--border-frost-subtle': rgbaFromTriplet(frostRgb, 0.35),
    '--border-frost-medium': rgbaFromTriplet(frostRgb, 0.45),
    '--border-frost-strong': rgbaFromTriplet(frostRgb, 0.65),
    '--border-frost-light': rgbaFromTriplet(frostRgb, 0.25),
    '--border-frost-row': rgbaFromTriplet(frostRgb, 0.4),
    '--border-frost-divider': rgbaFromTriplet(frostRgb, 0.3),
    '--border-frost-chip': rgbaFromTriplet(frostRgb, 0.62),
    '--border-frost-emphasis': rgbaFromTriplet(frostRgb, 0.6),
    '--border-frost-popover': rgbaFromTriplet(frostRgb, 0.75),
    '--material-list-border': rgbaFromTriplet(frostRgb, 0.62),
    '--material-list-highlight': glass.highlight,
    '--stripe-frost': rgbaFromTriplet(frostRgb, 0.12),
    '--surface-input': s(0.35),
    '--surface-input-light': s(0.25),
    '--surface-input-soft': s(0.32),
    '--surface-input-strong': s(0.55),
    '--surface-input-muted': s(0.5),
    '--surface-input-overlay': s(0.45),
    '--surface-input-glass': s(0.28),
    '--surface-input-frosted': s(0.7),
    '--surface-marker': s(0.9),
    '--surface-knob': derived.knobHex,
    '--icon-chevron': chevronDataUri(ink.edge),
    '--surface-ice-sticky': rgbaFromTriplet(iceRgb, 0.85),
    '--surface-glass-faint': glass.faint,
    '--surface-glass-veil': glass.veil,
    '--surface-pane-faint': s(0.2),
    '--surface-pane-muted': s(0.3),
    '--surface-control-bg': s(0.4),
    '--surface-segment-active': s(0.55),
    '--surface-popover-strong': s(0.96),
    '--surface-popover-solid': s(0.97),
    '--inset-glass-highlight': glass.insetHighlight,
    '--surface-ice-spotlight': rgbaFromTriplet(iceRgb, 0.9),
    '--surface-neutral': rgbaFromTriplet(slateRgb, 0.04),
    '--surface-neutral-medium': rgbaFromTriplet(slateRgb, 0.06),
    '--surface-neutral-strong': rgbaFromTriplet(slateRgb, 0.1),
    '--surface-neutral-muted': rgbaFromTriplet(slateRgb, 0.12),
    '--surface-neutral-overlay': rgbaFromTriplet(slateRgb, 0.28),
    '--border-neutral-medium': rgbaFromTriplet(slateRgb, 0.45),
    '--border-neutral': rgbaFromTriplet(slateRgb, 0.2),
    '--surface-overlay-dark': 'rgba(12, 24, 36, 0.25)',
    '--fill-slate-medium': rgbaFromTriplet(slateRgb, 0.35),
    '--fill-slate-strong': rgbaFromTriplet(slateRgb, 0.45),
    '--ring-slate': rgbaFromTriplet(slateRgb, 0.62),
    '--text-decoration-muted': rgbaFromTriplet(slateRgb, 0.55),
    '--surface-scrub-handle': rgbaFromTriplet(accentRgb, 0.55),
    '--surface-waveform-shine-start': s(0.22),
    '--surface-waveform-shine-end': rgbaFromTriplet(rgbTriplet(surfaces.iceDeep, '214, 230, 242'), 0.35),
    '--surface-popover': s(0.94),
    '--focus-accent-ring': `0 0 0 1px ${rgbaFromTriplet(accentRgb, 0.2)}`,
    '--focus-ring-strong': `0 0 0 2px ${rgbaFromTriplet(accentRgb, 0.55)}`,
    '--focus-ring-color': rgbaFromTriplet(accentRgb, 0.85),
    '--surface-frost': rgbaFromTriplet(frostRgb, 0.45),
    '--hover-accent-subtle': rgbaFromTriplet(accentRgb, 0.15),
    '--hover-accent': rgbaFromTriplet(accentRgb, 0.18),
    '--hover-accent-medium': rgbaFromTriplet(accentRgb, 0.22),
    '--hover-accent-row': rgbaFromTriplet(accentRgb, 0.14),
    '--surface-accent-row': rgbaFromTriplet(accentRgb, 0.08),
    '--surface-accent-focused': rgbaFromTriplet(accentRgb, 0.16),
    '--surface-accent-faint': rgbaFromTriplet(accentRgb, 0.1),
    '--ring-accent-pulse': rgbaFromTriplet(accentRgb, 0.35),
    '--surface-accent-chip': rgbaFromTriplet(accentRgb, 0.32),
    '--surface-accent-highlight': rgbaFromTriplet(accentRgb, 0.25),
    '--surface-accent-emphasis': rgbaFromTriplet(accentRgb, 0.28),
    '--border-accent-medium': rgbaFromTriplet(accentRgb, 0.55),
    '--active-accent-border': rgbaFromTriplet(accentRgb, 0.85),
    '--border-accent': rgbaFromTriplet(accentRgb, 0.65),
    '--border-accent-subtle': rgbaFromTriplet(accentRgb, 0.45),
    '--surface-ink-muted': rgbaFromTriplet(inkRgb, 0.18),
    '--grid-major': rgbaFromTriplet(slateRgb, 0.11),
    '--grid-sub': rgbaFromTriplet(slateRgb, 0.075),
    '--grid-second': rgbaFromTriplet(slateRgb, 0.05),
    '--grid-half': rgbaFromTriplet(slateRgb, 0.04),
    '--grid-fine': rgbaFromTriplet(slateRgb, 0.03),
    ...buildElevationTokens(mode, elevationStyle, inkRgb, frostRgb, accentRgb, glowStrength),
  }
}

function buildStatusChrome(status: ThemeInput['status']): Record<string, string> {
  const warnRgb = rgbTriplet(status.warn, '154, 69, 0')
  const errorRgb = rgbTriplet(status.error, '180, 35, 24')
  const successRgb = rgbTriplet(status.successText, '45, 122, 79')

  return {
    '--warn-rgb': warnRgb,
    '--status-error-rgb': errorRgb,
    '--status-success-rgb': successRgb,
    '--surface-warn': rgbaFromTriplet(warnRgb, 0.06),
    '--surface-warn-medium': rgbaFromTriplet(warnRgb, 0.1),
    '--border-warn': rgbaFromTriplet(warnRgb, 0.35),
    '--border-warn-subtle': rgbaFromTriplet(warnRgb, 0.2),
    '--surface-success': rgbaFromTriplet(successRgb, 0.12),
    '--surface-success-medium': rgbaFromTriplet(successRgb, 0.18),
    '--border-success': rgbaFromTriplet(successRgb, 0.45),
    '--border-success-subtle': rgbaFromTriplet(successRgb, 0.28),
    '--surface-error': rgbaFromTriplet(errorRgb, 0.1),
    '--status-error-hover': rgbaFromTriplet(errorRgb, 0.14),
    '--border-error': rgbaFromTriplet(errorRgb, 0.35),
    '--border-error-subtle': rgbaFromTriplet(errorRgb, 0.2),
  }
}

/** Lane-linked semantic surfaces (Phase 2c). */
function buildSemanticLaneChrome(
  trackLanes: Record<string, TrackLaneOutput>,
  derived: DerivedThemeSpec,
  chromeHex: string,
): Record<string, string> {
  const elementsRgb = rgbTriplet(trackLanes.elements?.color ?? '#3d7dd6', '61, 125, 214')
  const accentRgb = rgbTriplet(chromeHex, '118, 159, 205')
  const warmRgb = rgbTriplet(derived.annotations.annotations, '204, 88, 74')
  const tealRgb = rgbTriplet(derived.blade.path, '4, 191, 173')
  const forestRgbTriplet = rgbTriplet(derived.blade.depth, '1, 64, 58')
  const sageRgb = rgbTriplet(derived.blade.movement, '191, 204, 118')
  const slateRgb = rgbTriplet(derived.semantics.spin, '100, 109, 120')

  return {
    '--lane-elements-rgb': elementsRgb,
    '--surface-path-clip': rgbaFromTriplet(tealRgb, 0.18),
    '--border-path-clip': rgbaFromTriplet(tealRgb, 0.75),
    '--surface-path-clip-active': rgbaFromTriplet(tealRgb, 0.32),
    '--surface-waveform-played': rgbaFromTriplet(elementsRgb, 0.55),
    '--surface-notes-lane': rgbaFromTriplet(warmRgb, 0.04),
    '--surface-scrub-label': rgbaFromTriplet(accentRgb, 0.92),
    '--ring-coral': rgbaFromTriplet(warmRgb, 0.35),
    '--surface-coral-soft': rgbaFromTriplet(warmRgb, 0.2),
    '--border-coral': rgbaFromTriplet(warmRgb, 0.55),
    '--surface-coral-chip': rgbaFromTriplet(warmRgb, 0.22),
    '--surface-coral-muted': rgbaFromTriplet(warmRgb, 0.06),
    '--surface-coral-select': rgbaFromTriplet(warmRgb, 0.08),
    '--border-coral-strong': rgbaFromTriplet(warmRgb, 0.65),
    '--border-coral-medium': rgbaFromTriplet(warmRgb, 0.45),
    '--inset-coral': rgbaFromTriplet(warmRgb, 0.25),
    '--border-sage': rgbaFromTriplet(sageRgb, 0.75),
    '--surface-sage': rgbaFromTriplet(sageRgb, 0.22),
    '--fill-sage-medium': rgbaFromTriplet(sageRgb, 0.55),
    '--border-forest-muted': rgbaFromTriplet(forestRgbTriplet, 0.45),
    '--surface-forest-muted': rgbaFromTriplet(forestRgbTriplet, 0.08),
    '--surface-forest-soft': rgbaFromTriplet(forestRgbTriplet, 0.2),
    '--surface-forest-faint': rgbaFromTriplet(forestRgbTriplet, 0.1),
    '--fill-forest-deep': rgbaFromTriplet(forestRgbTriplet, 0.55),
    '--ring-teal': rgbaFromTriplet(tealRgb, 0.25),
    '--glow-teal': rgbaFromTriplet(tealRgb, 0.55),
    '--surface-teal': rgbaFromTriplet(tealRgb, 0.2),
    '--surface-teal-muted': rgbaFromTriplet(tealRgb, 0.1),
    '--surface-teal-chip': rgbaFromTriplet(tealRgb, 0.14),
    '--surface-teal-selected': rgbaFromTriplet(tealRgb, 0.16),
    '--surface-teal-light': rgbaFromTriplet(tealRgb, 0.12),
    '--fill-teal-soft': rgbaFromTriplet(tealRgb, 0.35),
    '--border-teal': rgbaFromTriplet(tealRgb, 0.55),
    '--border-teal-muted': rgbaFromTriplet(tealRgb, 0.5),
    '--border-teal-subtle': rgbaFromTriplet(tealRgb, 0.22),
    '--surface-accent-muted': rgbaFromTriplet(accentRgb, 0.12),
    '--surface-accent-soft': rgbaFromTriplet(accentRgb, 0.2),
    '--stroke-accent-muted': rgbaFromTriplet(accentRgb, 0.45),
    '--fill-accent-medium': rgbaFromTriplet(accentRgb, 0.55),
    '--beat-grid': rgbaFromTriplet(slateRgb, 0.18),
  }
}

function buildRinkSurfaceFilter(inkRgb: string, strength: number): string {
  const s = Math.max(0, Math.min(1, strength))
  if (s <= 0.01) return 'none'
  const soft = Math.round(s * 1000) / 1000
  const tight = Math.round(s * 0.5 * 1000) / 1000
  return `drop-shadow(0 12px 40px rgba(${inkRgb}, ${soft * 0.1})) drop-shadow(0 2px 8px rgba(${inkRgb}, ${tight * 0.1}))`
}

/** Phase 3: OKLCH-derived palette/surfaces/lanes from anchors. */
export function buildTheme(input: ThemeInput): ThemeOutput {
  const { anchors, lanes, status } = input
  const mode = input.mode ?? 'light'
  const { material, chromaDerive } = resolveThemeMaterial(input)
  const derive = deriveConfigFromMaterial(material, chromaDerive)
  const derived = deriveThemeSpec(anchors, material, mode, derive)

  const palette = derived.palette
  const surfaces = derived.surfaces
  const ink = derived.ink
  const semantics = derived.semantics
  const progressFills = derived.progressFills
  const rink = derived.rink
  const glass = derived.glass

  const trackLanes: Record<string, TrackLaneOutput> = {}
  const trackClipVars: Record<string, string> = {}
  for (const [id, lane] of Object.entries(lanes)) {
    const color =
      lane.color ?? resolveLaneColor(lane.anchor, derived.laneColors, anchors)
    const clipSource =
      lane.clipColor ??
      (lane.anchor === 'theatrical' ? derived.blade.path : color)
    const clip = clipRgba(clipSource, lane.clipAlpha)
    trackLanes[id] = {
      label: lane.label,
      color,
      clip,
    }
    trackClipVars[`--track-${id}-clip`] = clip
  }

  const progressFillVars: Record<string, string> = {}
  progressFills.forEach((fill, i) => {
    progressFillVars[`--progress-fill-${i}`] = fill
  })

  const semanticLane = buildSemanticLaneChrome(trackLanes, derived, anchors.chrome)

  const { blade, annotations: ann } = derived
  const inkRgb = rgbTriplet(ink.primary, '46, 74, 99')
  const rinkGlowStrength = chromaDerive.rinkGlowStrength ?? DEFAULT_CHROMA_DERIVE.rinkGlowStrength

  const cssVars: Record<string, string> = {
    '--palette-100': palette['100'],
    '--palette-200': palette['200'],
    '--palette-300': palette['300'],
    '--palette-400': palette['400'],
    '--accent-sage': blade.movement,
    '--accent-coral': ann.annotations,
    '--accent-slate': semantics.spin,
    '--forest-rgb': forestRgb(blade.depth),
    '--teal-rgb': tealRgb(blade.path),
    '--accent-forest': blade.depth,
    '--accent-teal': blade.path,
    '--path': blade.path,
    '--canvas-void': surfaces.canvasVoid,
    '--ice': surfaces.ice,
    '--ice-surface': surfaces.iceSurface,
    '--ice-deep': surfaces.iceDeep,
    '--ice-shadow': surfaces.iceShadow,
    '--frost': surfaces.frost,
    '--accent': anchors.chrome,
    '--text': ink.primary,
    '--ink': ink.primary,
    '--blade': ink.blade,
    '--edge': ink.edge,
    '--jump': semantics.jump,
    '--spin': semantics.spin,
    '--step': semantics.step,
    '--ember': semantics.ember,
    '--status-info': anchors.chrome,
    '--success': status.successText,
    '--fail': status.fail,
    '--warn': status.warn,
    '--status-block': status.block,
    '--status-caution': status.caution,
    '--status-error': status.error,
    '--status-success-text': status.successText,
    '--rink-boards': rink.boards,
    '--rink-center': rink.center,
    '--rink-quarter': rink.quarter,
    '--rink-goal': rink.goal,
    '--rink-faceoff': rink.faceoff,
    '--rink-surface-filter': buildRinkSurfaceFilter(inkRgb, rinkGlowStrength),
    '--track-ruler': trackLanes.ruler?.color ?? '#4a6278',
    '--track-elements': trackLanes.elements?.color ?? '#3d7dd6',
    '--track-steps': trackLanes.steps?.color ?? '#7fa318',
    '--track-music': trackLanes.music?.color ?? '#5c6b7a',
    '--track-notes': trackLanes.notes?.color ?? '#e85d4a',
    '--track-expression': trackLanes.expression?.color ?? '#028a7d',
    '--track-chapters': trackLanes.chapters?.color ?? '#6b5b95',
    ...trackClipVars,
    ...progressFillVars,
    ...emitMaterialTokens(material, glass, rgbTriplet(anchors.chrome, '118, 159, 205'), mode),
    ...buildChromeTokens(
      surfaces,
      anchors,
      ink,
      semantics,
      glass,
      derived,
      mode,
      material.elevationStyle,
      material.glowStrength,
    ),
    ...buildStatusChrome(status),
    ...semanticLane,
  }

  return {
    cssVars,
    trackLanes,
    palette: { ...palette },
    accents: {
      sage: blade.movement,
      coral: ann.annotations,
      slate: semantics.spin,
      forest: blade.depth,
      teal: blade.path,
    },
    progressFills: [...progressFills],
  }
}

export function themeToCssBlock(output: ThemeOutput): string {
  const lines = Object.entries(output.cssVars)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `  ${k}: ${v};`)
  return `:root {\n${lines.join('\n')}\n}\n`
}

export function themeToTsModule(output: ThemeOutput): string {
  const palette = JSON.stringify(output.palette, null, 2)
    .replace(/"(\d+)":/g, '$1:')
    .replace(/"/g, "'")
  const accents = JSON.stringify(output.accents, null, 2).replace(/"/g, "'")
  const lanes = JSON.stringify(output.trackLanes, null, 2).replace(/"/g, "'")
  const fills = JSON.stringify(output.progressFills, null, 2).replace(/"/g, "'")

  return `/** Generated by theme:build — do not edit. */
export const PALETTE = ${palette.replace(/'(\d+)'/g, '$1')} as const

export const ACCENTS = ${accents} as const

export const TRACK_LANES = ${lanes} as const

export const PROGRESS_FILLS = ${fills} as const
`
}

export function themeToRenderJson(output: ThemeOutput, anchors: ThemeInput['anchors']): object {
  return {
    themeId: 'edges.studio.default',
    version: '1.3',
    description: 'Studio render theme — generated from anchors.default.json',
    palette: {
      100: output.palette['100'].toUpperCase(),
      200: output.palette['200'].toUpperCase(),
      300: output.palette['300'].toUpperCase(),
      400: output.palette['400'].toUpperCase(),
    },
    accents: {
      sage: output.accents.sage.toUpperCase(),
      coral: output.accents.coral.toUpperCase(),
      slate: output.accents.slate.toUpperCase(),
      forest: output.accents.forest.toUpperCase(),
      teal: output.accents.teal.toUpperCase(),
    },
    tracks: Object.fromEntries(
      Object.entries(output.trackLanes).map(([id, lane]) => [
        id,
        { label: lane.label, color: lane.color.toUpperCase(), clip: lane.clip },
      ]),
    ),
  }
}
