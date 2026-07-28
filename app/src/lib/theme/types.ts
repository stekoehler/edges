export interface ThemeSurfaces {
  canvasVoid: string
  ice: string
  iceSurface: string
  iceDeep: string
  iceShadow: string
  frost: string
}

export interface ThemeInk {
  primary: string
  blade: string
  edge: string
}

export interface ThemeSemantics {
  jump: string
  spin: string
  step: string
  ember: string
}

export interface ThemeRink {
  boards: string
  center: string
  quarter: string
  goal: string
  faceoff: string
}

export type ThemeMode = 'light' | 'dark'

export type ElevationStyle = 'auto' | 'shadow' | 'glow'

/** Chroma-only derivation — rink field appearance. */
export interface ChromaDerive {
  /** -1–1: L shift on iceSurface vs default mix. */
  iceDepth: number
  /** 0–1: drop-shadow halo around the rink sheet (independent of pane glow). */
  rinkGlowStrength: number
}

export const DEFAULT_CHROMA_DERIVE: ChromaDerive = {
  iceDepth: 0,
  rinkGlowStrength: 1,
}

/** Advanced derivation knobs — safe defaults; presets do not override. */
export interface ThemeDeriveConfig extends ChromaDerive {
  /** 0–1: scrim hue pull toward surface. */
  veilStrength: number
  /** auto = shadow in light, glow in dark. */
  elevationStyle: ElevationStyle
  /** 0–1: pane glow intensity when elevation resolves to glow (dark auto, or forced glow). */
  glowStrength: number
}

export const DEFAULT_DERIVE_LIGHT: ThemeDeriveConfig = {
  veilStrength: 0.12,
  iceDepth: 0,
  rinkGlowStrength: 1,
  elevationStyle: 'auto',
  glowStrength: 0,
}

export const DEFAULT_DERIVE_DARK: ThemeDeriveConfig = {
  veilStrength: 0.3,
  iceDepth: 0,
  rinkGlowStrength: 1,
  elevationStyle: 'auto',
  glowStrength: 0,
}

export const DEFAULT_DERIVE_ICE_LIGHT: ThemeDeriveConfig = {
  ...DEFAULT_DERIVE_LIGHT,
  iceDepth: 0.8,
}

export function defaultDeriveForMode(mode: ThemeMode): ThemeDeriveConfig {
  return mode === 'dark' ? { ...DEFAULT_DERIVE_DARK } : { ...DEFAULT_DERIVE_LIGHT }
}

/** Derive defaults when Ice preset is active (light rink depth). */
export function defaultDeriveForPreset(presetId: string | null, mode: ThemeMode): ThemeDeriveConfig {
  const base = defaultDeriveForMode(mode)
  if (presetId === 'ice' && mode === 'light') return { ...DEFAULT_DERIVE_ICE_LIGHT }
  return base
}

export function defaultChromaDeriveForPreset(presetId: string | null, mode: ThemeMode): ChromaDerive {
  return {
    ...DEFAULT_CHROMA_DERIVE,
    iceDepth: defaultDeriveForPreset(presetId, mode).iceDepth,
  }
}

/** Locked dark glass chrome — border unlinked from light preset values. */
export const DEFAULT_GLASS_DARK: Pick<ThemeGlassConfig, 'border' | 'edge' | 'highlight'> = {
  border: 0,
  edge: 0,
  highlight: 0,
}

export function glassForMode(glass: ThemeGlassConfig, mode: ThemeMode): ThemeGlassConfig {
  if (mode === 'light') return { ...glass }
  return { ...glass, ...DEFAULT_GLASS_DARK }
}

/** Pane glass opacity knobs — RGB computed at build time from palette scrim + frost. */
export interface ThemeGlassConfig {
  paneBg: number
  paneHeader: number
  border: number
  /** Frost-tinted edge (uses derived frost color). */
  edge: number
  highlight: number
  /** Backdrop blur radius (px) for floating panes. */
  blur: number
  /** Backdrop saturation multiplier for floating panes. */
  saturation: number
  /** Optional; defaults derived from paneBg. */
  veil?: number
  faint?: number
  insetHighlight?: number
}

export interface ThemeGlass {
  bg: string
  bgHeader: string
  border: string
  edge: string
  highlight: string
  veil: string
  faint: string
  insetHighlight: string
}

/** Coach-editable colors — two metas: program identity vs studio chrome. */
export interface ThemeAnchors {
  /** Program meta — ice field, lanes, rink traces. */
  surface: string
  ink: string
  /** Neutral grey axis — muted text, ruler/music lanes, grids. */
  slate: string
  /** Elements lane, jump markers on rink. */
  elements: string
  /** Blade path on ice — derives depth, movement, steps, theatrical. */
  path: string
  /** Notes lane, playhead, chapters root (not compliance red). */
  annotations: string
  /** Studio chrome — frost field wash, borders (not program lanes). */
  tint: string
  /** Studio chrome — tabs, buttons, hovers. */
  chrome: string
}

export interface BladeFamily {
  path: string
  depth: string
  movement: string
  stepsLane: string
  theatricalLane: string
}

export interface AnnotationFamily {
  annotations: string
  notesLane: string
  chaptersLane: string
  ember: string
}

export interface LaneSpec {
  anchor: string
  label: string
  /** Override derived lane color (rare). */
  color?: string
  clipAlpha: number
  /** When clip RGB differs from label color (e.g. theatrical lane). */
  clipColor?: string
}

export interface ThemeSystemColors {
  /** Warnings, caution banners, soft alerts. */
  warn: string
  /** Affirmative actions — Stage, Save, compliant, granted. */
  success: string
  /** Errors, destructive actions, compliance blocks. */
  error: string
  /** Links, primary actions, info accents. */
  info: string
}

export interface ThemeInput {
  version: number
  description?: string
  anchors: ThemeAnchors
  lanes: Record<string, LaneSpec>
  /** Phase 3: derived from anchors when omitted. */
  derived?: Record<string, string>
  palette?: Record<string, string>
  surfaces?: ThemeSurfaces
  ink?: ThemeInk
  semantics?: ThemeSemantics
  status: Record<string, string>
  rink?: ThemeRink
  glass: ThemeGlassConfig
  /** v3 material bundle — when set, overrides glass + material slice of derive. */
  material?: import('./material').Material
  chromaDerive?: ChromaDerive
  progressFills?: string[]
  mode?: ThemeMode
  derive?: ThemeDeriveConfig
}

export interface TrackLaneOutput {
  label: string
  color: string
  clip: string
}

export interface ThemeOutput {
  cssVars: Record<string, string>
  trackLanes: Record<string, TrackLaneOutput>
  palette: Record<string, string>
  accents: {
    sage: string
    coral: string
    slate: string
    forest: string
    teal: string
  }
  progressFills: string[]
}
