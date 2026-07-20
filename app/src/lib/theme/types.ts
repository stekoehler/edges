export interface ThemeAnchors {
  surface: string
  ink: string
  accent: string
  warm: string
  movement: string
  depth: string
  teal: string
  chapters: string
}

export interface LaneSpec {
  anchor: string
  label: string
  color: string
  clipAlpha: number
  /** When clip RGB differs from label color (e.g. theatrical lane). */
  clipColor?: string
}

export interface ThemeInput {
  version: number
  description?: string
  anchors: ThemeAnchors
  lanes: Record<string, LaneSpec>
  derived: Record<string, string>
  palette: Record<string, string>
  surfaces: Record<string, string>
  ink: Record<string, string>
  semantics: Record<string, string>
  status: Record<string, string>
  rink: Record<string, string>
  glass: Record<string, string>
  progressFills: string[]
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
