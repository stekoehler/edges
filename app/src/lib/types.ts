import type { BeatMapEntry, MusicPhrase } from './music/types'
import type { AthleteProfile } from './types-athlete'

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
  /** Coach override of a step_sequence's auto-derived level (real turns still drive the rest). */
  levelOverride?: 'B' | '2' | '3' | '4'
}

export interface ProgramEvent {
  id: string
  kind: 'element' | 'transition' | 'step' | 'choreo' | 'pose' | 'theatrical'
  label?: string
  /** Catalogue token id for choreo / pose / theatrical beats. */
  expressionId?: string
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
  /** Links a choreo move to its protocol choreo_sequence container. */
  choreoSequenceRef?: string
}

export interface AnnotationAnchor {
  eventId?: string
  atSec?: number
  /** Explicit span override (min 1s). When unset, derives from linked element or 1s. */
  durationSec?: number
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

export type ProgramSegment = 'short' | 'free' | 'show'
export type RulesetMode = 'auto' | 'manual'

export type ComplianceConstraintKind =
  | 'spin.noFeatures'
  | 'element.forbiddenTypes'
  | 'jump.maxRevolution'

export interface ComplianceConstraintSpinNoFeatures {
  kind: 'spin.noFeatures'
  message?: string
}

export interface ComplianceConstraintForbiddenTypes {
  kind: 'element.forbiddenTypes'
  types: string[]
  message?: string
}

export interface ComplianceConstraintJumpMaxRevolution {
  kind: 'jump.maxRevolution'
  max: number
  message?: string
}

export type ComplianceConstraint =
  | ComplianceConstraintSpinNoFeatures
  | ComplianceConstraintForbiddenTypes
  | ComplianceConstraintJumpMaxRevolution

export type CustomProfileRuleEffect = 'require' | 'forbid' | 'min' | 'max' | 'exact'

export type SpinFeatureFlag = 'flyIn' | 'changeFoot' | 'combo'

export interface SpinFeatureWhen {
  flyIn?: boolean
  changeFoot?: boolean
}

export type CustomProfileRuleScope =
  | 'duration.total'
  | 'jump.axel'
  | 'jump.rotation'
  | 'jump.code'
  | 'spin.features'
  | 'spin.code'
  | 'element.type'

export interface CustomProfileRuleTarget {
  codes?: string[]
  types?: string[]
  axelCode?: string
  /** `block` (default) or `allow` for jump.code forbid rules. */
  listMode?: 'block' | 'allow'
  /** spin.features — omit for legacy all-features (fly-in, change of foot, combo). */
  features?: SpinFeatureFlag[]
  /** spin.features — only evaluate spins matching these flags (e.g. forbid fly-in when changeFoot). */
  when?: SpinFeatureWhen
}

export interface CustomProfileRule {
  id: string
  effect: CustomProfileRuleEffect
  scope: CustomProfileRuleScope
  target?: CustomProfileRuleTarget
  value?: number
  /** Tolerance in seconds (e.g. duration.total ± grace). */
  graceSec?: number
  message?: string
}

export interface ComplianceOverlay {
  id: string
  label: string
  /** Absent or 1 = v1 chip constraints; 2 = rules array. */
  schemaVersion?: 1 | 2
  constraints?: ComplianceConstraint[]
  rules?: CustomProfileRule[]
  extendsProfileId?: string
  createdUtc?: string
  updatedUtc?: string
}

export interface ProgramCompetition {
  category?: string
  gender?: string
  season?: string
}

/** Skater-derived inputs captured on the program at design time (WP-A). */
export interface ProgramDesignInputs {
  /** Glide speed used for path timing, playback, and ice-coverage analytics. */
  speedMps: number
  /** When this snapshot was written (ISO 8601). */
  capturedAtUtc?: string
  /** Athlete profile id at capture time, if known. */
  sourceAthleteId?: string
}

/**
 * PCS forecast snapshot, captured from the athlete profile at export/save time so it
 * transports through athlete-stripped handoff instead of collapsing to zero. Read-time
 * fallback only — a live athlete profile always wins when one is attached.
 */
export interface ProgramPcsSnapshot {
  composition: number
  presentation: number
  skatingSkills: number
  segmentFactor: number
  /** When this snapshot was captured (ISO 8601). */
  capturedAtUtc?: string
  /** Athlete profile id it was computed from, if known. */
  sourceAthleteId?: string
}

export interface ProgramDocument {
  formatVersion: string
  /** Stable program identity — independent of filename (WP-02). */
  documentId?: string
  meta?: {
    title?: string
    skater?: string
    /** Links program to athlete profile — round-trips in .edges (WP-02). */
    athleteId?: string
    choreographer?: string
    /** Program-wide handoff notes — Context → Program tab; not timeline annotations. */
    notes?: string
    /** Design-time skater inputs — snapshot, not live-referenced from athlete profile. */
    designInputs?: ProgramDesignInputs
    /** PCS forecast snapshot — transports through athlete-stripped handoff. */
    pcs?: ProgramPcsSnapshot
    analytics?: {
      iceCoverage?: IceCoverageAnalytics
    }
  }
  discipline: string
  segment?: string
  /** Competition axes used to derive requirements profiles (ISU category, gender, season). */
  competition?: ProgramCompetition
  ruleset?: {
    id?: string
    sovTableId?: string
    /** auto = derive id from competition context; manual = coach-picked profile id. */
    mode?: RulesetMode
    /** Coach marginal rules — travels on program; evaluated after base profile. */
    overlay?: ComplianceOverlay
  }
  rink: {
    standard: string
    units: string
    origin: string
    axes: string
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
  /** Anonymous local install marker at first pack (WP-02). */
  createdBy?: string
  lastModifiedBy?: string
  /** App version that wrote this package (WP-02). */
  writerAppVersion?: string
  program: {
    filename: string
    formatVersion: string
    title?: string
    documentId?: string
    skater?: string
    season?: string
    athleteId?: string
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
  /** Cheap athlete summary when athlete.json is bundled (WP-02). */
  athlete?: {
    filename: string
    athleteId: string
    label?: string
  }
  /** Library glance snapshot — stamped on save/export (additive). */
  library?: {
    tss?: number
    tes?: number
    pcs?: number
    rulesetId?: string
    rulesetLabel?: string
    overlayLabel?: string
    complianceStatus: 'pass' | 'warn' | 'fail' | 'deferred' | 'unknown'
    complianceFailCount?: number
    complianceWarnCount?: number
    topFindings?: string[]
    stampedAt: string
  }
}

export interface LoadedPackage {
  manifest: PackageManifest
  program: ProgramDocument
  audioBlob: Blob | null
  /** Bundled athlete profile from athlete.json when present. */
  athleteProfile?: AthleteProfile
  /** True when program references audioRef but zip had no bundled audio and cache miss. */
  musicMissing?: boolean
  /**
   * True when the opened file itself carried its music, or the coach attached it here — not when it
   * came from the cache. Decides whether saving puts the song in the file.
   */
  musicInFile?: boolean
  /** Non-fatal load notices (e.g. newer formatVersion than app). */
  warnings?: string[]
}

export type FindingStatus = 'PASS' | 'FAIL' | 'WARN'
export type FindingSource = 'base' | 'overlay' | 'athlete'

export interface Finding {
  status: FindingStatus
  message: string
  source?: FindingSource
}

export interface ScoredElement {
  id: string
  code: string
  cached: number
  engine: number
}
