import type { ThemeInput, ThemeOutput, TrackLaneOutput } from './types'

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

/** Chrome tokens derived from frost / accent / ink / slate (Phase 2a). */
function buildChromeTokens(
  surfaces: ThemeInput['surfaces'],
  anchors: ThemeInput['anchors'],
  ink: ThemeInput['ink'],
  semantics: ThemeInput['semantics'],
): Record<string, string> {
  const frostRgb = rgbTriplet(surfaces.frost, '185, 215, 234')
  const accentRgb = rgbTriplet(anchors.accent, '118, 159, 205')
  const inkRgb = rgbTriplet(ink.primary, '46, 74, 99')
  const slateRgb = rgbTriplet(semantics.spin, '100, 109, 120')
  const warmRgb = rgbTriplet(anchors.warm, '204, 88, 74')

  return {
    '--frost-rgb': frostRgb,
    '--accent-rgb': accentRgb,
    '--ink-rgb': inkRgb,
    '--slate-rgb': slateRgb,
    '--warm-rgb': warmRgb,
    '--border-frost': rgbaFromTriplet(frostRgb, 0.55),
    '--border-frost-subtle': rgbaFromTriplet(frostRgb, 0.35),
    '--border-frost-medium': rgbaFromTriplet(frostRgb, 0.45),
    '--border-frost-strong': rgbaFromTriplet(frostRgb, 0.65),
    '--surface-input': 'rgba(255, 255, 255, 0.35)',
    '--surface-input-strong': 'rgba(255, 255, 255, 0.55)',
    '--surface-input-muted': 'rgba(255, 255, 255, 0.5)',
    '--surface-popover': 'rgba(255, 255, 255, 0.94)',
    '--focus-accent-ring': `0 0 0 1px ${rgbaFromTriplet(accentRgb, 0.2)}`,
    '--surface-frost': rgbaFromTriplet(frostRgb, 0.45),
    '--hover-accent-subtle': rgbaFromTriplet(accentRgb, 0.15),
    '--hover-accent': rgbaFromTriplet(accentRgb, 0.18),
    '--hover-accent-medium': rgbaFromTriplet(accentRgb, 0.22),
    '--active-accent-border': rgbaFromTriplet(accentRgb, 0.85),
    '--border-accent': rgbaFromTriplet(accentRgb, 0.65),
    '--border-accent-subtle': rgbaFromTriplet(accentRgb, 0.45),
    '--shadow-ink': `0 12px 32px ${rgbaFromTriplet(inkRgb, 0.18)}`,
    '--shadow-ink-pane':
      `0 24px 48px -12px ${rgbaFromTriplet(inkRgb, 0.2)}, 0 8px 16px -8px ${rgbaFromTriplet(inkRgb, 0.12)}`,
    '--shadow-ink-pane-lift':
      `0 32px 64px -14px ${rgbaFromTriplet(inkRgb, 0.26)}, 0 12px 24px -10px ${rgbaFromTriplet(inkRgb, 0.16)}`,
    '--shadow-ink-clip': `0 4px 10px ${rgbaFromTriplet(inkRgb, 0.22)}`,
    '--grid-major': rgbaFromTriplet(slateRgb, 0.11),
    '--grid-sub': rgbaFromTriplet(slateRgb, 0.075),
    '--grid-second': rgbaFromTriplet(slateRgb, 0.05),
    '--grid-half': rgbaFromTriplet(slateRgb, 0.04),
    '--grid-fine': rgbaFromTriplet(slateRgb, 0.03),
  }
}

/** Status surfaces and borders (Phase 2b). */
function buildStatusChrome(): Record<string, string> {
  const warnRgb = '230, 83, 0'
  const errorRgb = '180, 35, 24'
  const successRgb = '45, 122, 79'
  const errorHoverRgb = '248, 52, 70'

  return {
    '--warn-rgb': warnRgb,
    '--status-error-rgb': errorRgb,
    '--status-success-rgb': successRgb,
    '--surface-warn': rgbaFromTriplet(warnRgb, 0.06),
    '--surface-warn-medium': rgbaFromTriplet(warnRgb, 0.1),
    '--border-warn': rgbaFromTriplet(warnRgb, 0.35),
    '--border-warn-subtle': rgbaFromTriplet(warnRgb, 0.2),
    '--surface-success': rgbaFromTriplet(successRgb, 0.12),
    '--surface-error': rgbaFromTriplet(errorRgb, 0.1),
    '--status-error-hover': rgbaFromTriplet(errorHoverRgb, 0.1),
  }
}

/** Lane-linked semantic surfaces (Phase 2c). */
function buildSemanticLaneChrome(
  trackLanes: Record<string, TrackLaneOutput>,
  anchors: ThemeInput['anchors'],
): Record<string, string> {
  const elementsRgb = rgbTriplet(trackLanes.elements?.color ?? '#3d7dd6', '61, 125, 214')
  const accentRgb = rgbTriplet(anchors.accent, '118, 159, 205')
  const warmRgb = rgbTriplet(anchors.warm, '204, 88, 74')
  const tealRgb = rgbTriplet(anchors.teal, '4, 191, 173')

  return {
    '--lane-elements-rgb': elementsRgb,
    '--surface-path-clip': rgbaFromTriplet(elementsRgb, 0.18),
    '--border-path-clip': rgbaFromTriplet(elementsRgb, 0.75),
    '--surface-path-clip-active': rgbaFromTriplet(elementsRgb, 0.32),
    '--surface-waveform-played': rgbaFromTriplet(elementsRgb, 0.55),
    '--surface-notes-lane': rgbaFromTriplet(warmRgb, 0.04),
    '--surface-scrub-label': rgbaFromTriplet(warmRgb, 0.92),
    '--ring-coral': rgbaFromTriplet(warmRgb, 0.35),
    '--surface-coral-soft': rgbaFromTriplet(warmRgb, 0.2),
    '--border-coral': rgbaFromTriplet(warmRgb, 0.55),
    '--surface-coral-chip': rgbaFromTriplet(warmRgb, 0.22),
    '--border-coral-strong': rgbaFromTriplet(warmRgb, 0.65),
    '--inset-coral': rgbaFromTriplet(warmRgb, 0.25),
    '--ring-teal': rgbaFromTriplet(tealRgb, 0.25),
    '--glow-teal': rgbaFromTriplet(tealRgb, 0.55),
    '--surface-teal': rgbaFromTriplet(tealRgb, 0.2),
    '--border-teal': rgbaFromTriplet(tealRgb, 0.55),
    '--border-teal-subtle': rgbaFromTriplet(tealRgb, 0.22),
    '--surface-accent-muted': rgbaFromTriplet(accentRgb, 0.12),
    '--surface-accent-soft': rgbaFromTriplet(accentRgb, 0.2),
    '--stroke-accent-muted': rgbaFromTriplet(accentRgb, 0.45),
    '--fill-accent-medium': rgbaFromTriplet(accentRgb, 0.55),
    '--beat-grid': rgbaFromTriplet('74, 98, 120', 0.18),
  }
}

/** Phase 1: explicit shipped values from input. Phase 3: derive from anchors. */
export function buildTheme(input: ThemeInput): ThemeOutput {
  const { anchors, lanes, palette, surfaces, ink, semantics, status, rink, glass, progressFills } =
    input

  const trackLanes: Record<string, TrackLaneOutput> = {}
  for (const [id, lane] of Object.entries(lanes)) {
    trackLanes[id] = {
      label: lane.label,
      color: lane.color,
      clip: clipRgba(lane.clipColor ?? lane.color, lane.clipAlpha),
    }
  }

  const semanticLane = buildSemanticLaneChrome(trackLanes, anchors)

  const cssVars: Record<string, string> = {
    '--palette-100': palette['100'],
    '--palette-200': palette['200'],
    '--palette-300': palette['300'],
    '--palette-400': palette['400'],
    '--accent-sage': anchors.movement,
    '--accent-coral': anchors.warm,
    '--accent-slate': semantics.spin,
    '--forest-rgb': forestRgb(anchors.depth),
    '--teal-rgb': tealRgb(anchors.teal),
    '--accent-forest': anchors.depth,
    '--accent-teal': anchors.teal,
    '--canvas-void': surfaces.canvasVoid,
    '--ice': surfaces.ice,
    '--ice-surface': surfaces.iceSurface,
    '--ice-deep': surfaces.iceDeep,
    '--ice-shadow': surfaces.iceShadow,
    '--frost': surfaces.frost,
    '--accent': anchors.accent,
    '--ink': ink.primary,
    '--blade': ink.blade,
    '--edge': ink.edge,
    '--jump': semantics.jump,
    '--spin': semantics.spin,
    '--step': semantics.step,
    '--ember': semantics.ember,
    '--status-info': status.info,
    '--success': status.info,
    '--fail': status.fail,
    '--warn': status.warn,
    '--status-block': status.block,
    '--status-caution': status.caution,
    '--status-error': status.error,
    '--status-success-text': status.successText,
    '--rink-boards': rink.boards,
    '--rink-center': rink.center,
    '--rink-quarter': rink.quarter,
    '--track-ruler': trackLanes.ruler?.color ?? '#4a6278',
    '--track-elements': trackLanes.elements?.color ?? '#3d7dd6',
    '--track-steps': trackLanes.steps?.color ?? '#7fa318',
    '--track-music': trackLanes.music?.color ?? '#5c6b7a',
    '--track-expression': trackLanes.expression?.color ?? '#e85d4a',
    '--track-theatrical': trackLanes.theatrical?.color ?? '#028a7d',
    '--track-chapters': trackLanes.chapters?.color ?? '#6b5b95',
    '--glass-bg': glass.bg,
    '--glass-bg-header': glass.bgHeader,
    '--glass-border': glass.border,
    '--glass-edge': glass.edge,
    '--glass-highlight': glass.highlight,
    ...buildChromeTokens(surfaces, anchors, ink, semantics),
    ...buildStatusChrome(),
    ...semanticLane,
  }

  return {
    cssVars,
    trackLanes,
    palette: { ...palette },
    accents: {
      sage: anchors.movement,
      coral: anchors.warm,
      slate: semantics.spin,
      forest: anchors.depth,
      teal: anchors.teal,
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
      sage: anchors.movement.toUpperCase(),
      coral: anchors.warm.toUpperCase(),
      slate: output.accents.slate.toUpperCase(),
      forest: anchors.depth.toUpperCase(),
      teal: anchors.teal.toUpperCase(),
    },
    tracks: Object.fromEntries(
      Object.entries(output.trackLanes).map(([id, lane]) => [
        id,
        { label: lane.label, color: lane.color.toUpperCase(), clip: lane.clip },
      ]),
    ),
  }
}
