import type { BeatMapEntry, MusicPhrase } from './music/types'

export type { BeatMapEntry, MusicPhrase } from './music/types'

export interface Point {
  x: number
  y: number
}

export interface CubicSegment {
  p0: Point
  p1: Point
  p2: Point
  p3: Point
}

export interface PathCurve {
  kind: 'bezier'
  segments: CubicSegment[]
}

export interface SkaterState {
  pos: Point
  foot?: string
  edge?: string
  facing?: number
}

export interface ElementSpec {
  code: string
  type?: string
  callSigns?: string[]
  plannedBaseValue?: number
  plannedGOE?: number
  passNumber?: number
}

export interface ProgramEvent {
  id: string
  kind: 'element' | 'transition' | 'step' | 'choreo' | 'pose' | 'theatrical'
  label?: string
  time: {
    startSec: number
    durationSec?: number
    beat?: number
    phraseId?: string
  }
  entry?: SkaterState
  exit?: SkaterState
  path?: Point[]
  pathCurve?: PathCurve
  element?: ElementSpec
  beat?: { intent?: string; focus?: string }
  /** Links a movement-lane turn/step to its protocol step_sequence container. */
  stepSequenceRef?: string
}

export interface AnnotationAnchor {
  eventId?: string
  atSec?: number
  pos?: Point
  phraseId?: string
  channelZone?: 'head' | 'torso' | 'arms' | 'free_leg'
  skaterId?: string
}

export interface Annotation {
  id: string
  role: string
  anchor: AnnotationAnchor
  body: string
  mediaRef?: string
}

export interface ProtocolPlanItem {
  id: string
  code: string
  elementType?: string
  label?: string
  plannedGOE?: number
  plannedBaseValue?: number
  startSec: number
}

export interface ProgramChapter {
  id: string
  label: string
  startSec: number
  endSec: number
}

export interface IceCoverageAnalytics {
  computedAt: string
  touchFraction: number
  weightedFraction: number
  balanceScore: number
  stretchIndex: number
  pathCoverage: number
  zoneTime: Record<string, number>
  bladeWidthM: number
  engine: string
}


export interface ProgramDocument {
  formatVersion: string
  meta?: {
    title?: string
    skater?: string
    choreographer?: string
    analytics?: {
      iceCoverage?: IceCoverageAnalytics
    }
  }
  discipline: string
  segment?: string
  ruleset?: {
    id?: string
    sovTableId?: string
  }
  rink: {
    standard: string
    units: string
    origin: string
  }
  music: {
    audioRef?: string
    durationSec: number
    sourceLabel?: string
    beatMap?: BeatMapEntry[]
    phrases?: MusicPhrase[]
  }
  events: ProgramEvent[]
  chapters?: ProgramChapter[]
  /** Element sheet retained when the program is cleared — restore rows back into events. */
  protocolPlan?: { items: ProtocolPlanItem[] }
  annotations?: Annotation[]
  body?: unknown
}

export interface PackageManifest {
  packageVersion: string
  format: string
  createdUtc: string
  exportedBy?: string
  program: {
    filename: string
    formatVersion: string
    title?: string
  }
  ruleset?: {
    id?: string
    profileId?: string
    catalogues?: Record<string, string>
  }
  assets: {
    filename: string
    role: string
    sha256: string
    mimeType?: string
  }[]
}

export interface LoadedPackage {
  manifest: PackageManifest
  program: ProgramDocument
  audioBlob: Blob | null
  /** True when program references audioRef but zip had no bundled audio and cache miss. */
  musicMissing?: boolean
}

export type FindingStatus = 'PASS' | 'FAIL' | 'WARN'

export interface Finding {
  status: FindingStatus
  message: string
}

export interface ScoredElement {
  id: string
  code: string
  cached: number
  engine: number
}
