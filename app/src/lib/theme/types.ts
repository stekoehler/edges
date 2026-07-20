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
}

/** Pane glass opacity knobs — RGB computed at build time from white + frost. */
export interface ThemeGlassConfig {
  paneBg: number
  paneHeader: number
  border: number
  /** Frost-tinted edge (uses derived frost color). */
  edge: number
  highlight: number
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

export interface ThemeAnchors {
  surface: string
  ink: string
  accent: string
  /** Neutral grey axis — muted text, ruler/music lanes, grids (not accent-tinted). */
  slate: string
  warm: string
  movement: string
  depth: string
  teal: string
  chapters: string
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
  progressFills?: string[]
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
