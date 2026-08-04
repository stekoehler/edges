/**
 * Planned ice coverage from element anchors + drawn blade paths.
 * Planning metric only — not a judge PCS score. See docs/ICE_COVERAGE.md.
 */

import { cubicBezierLengthM, cubicPoint, DEFAULT_GLIDE_SPEED_MPS } from './pathMetrics'
import { eventDurationSec } from './durationDefaults'
import { ELEMENT_TYPE_DURATION_DEFAULTS } from './durationConstants'
import { eventsByTime } from './pathDraw'
import { pathConnectorClips } from './pathTimeline'
import { extractLegSegments } from './skaterTrajectory'
import { RINK_LENGTH_M, RINK_WIDTH_M } from '../rink/sheet-geometry'
import type { CubicSegment, ProgramEvent } from '../types'

export const ICE_COVERAGE_ENGINE = 'iceCoverage/v1'
export const DEFAULT_BLADE_WIDTH_M = 1.5
export const DEFAULT_CELL_SIZE_M = 0.5

/**
 * Per-cell dwell cap for weightedFraction is derived (see weightedCoverageCapSec), not flat —
 * a fixed second count would silently miscalibrate if a coach changes design speed. This is the
 * multiplier on "time to cross one cell in a straight line at design speed"
 * (cellSizeM / speedMps): a single ideal crossing takes ~0.09s at defaults (0.5m / 5.5m/s), but
 * curved paths cross at an angle and the sampling in collectTrajectorySamples naturally
 * compounds dwell in cells near a path's centerline from overlapping nearby samples — 2x that
 * ideal crossing lands close to the 15th-20th percentile of real touched-cell dwell measured on
 * the bundled Junior Ladies FS fixture (median was 0.27s), which is the calibration check that
 * mattered: most real glide-covered cells should earn full credit, only genuinely brief
 * disc-edge grazes should be docked.
 */
export const WEIGHTED_COVERAGE_CROSSING_MULTIPLIER = 2

export function weightedCoverageCapSec(cellSizeM: number, speedMps: number): number {
  return (cellSizeM / Math.max(speedMps, 0.1)) * WEIGHTED_COVERAGE_CROSSING_MULTIPLIER
}

/** Percentile of touched-cell dwell used as the heatmap's visual "full brightness" reference,
 *  instead of the single max cell — see buildHeatmap. */
export const HEATMAP_CLIP_PERCENTILE = 0.9

/**
 * Assumed fraction of the theoretical max swept area a realistically-routed program actually
 * achieves — see estimateCoverageCeilingFraction. A documented starting assumption, not a
 * derived constant: real choreography converges on center (opening/ending pose, and diagonal
 * transitions between opposite-side elements routing near the middle) far more than a naive
 * space-filling curve would, so a meaningful share of glide time re-sweeps already-covered
 * ground near the rink's center rather than reaching new ice. Revisit once there's enough real
 * program data to calibrate against instead of estimating from first principles.
 */
export const ROUTING_EFFICIENCY_ASSUMPTION = 0.6

export const ICE_ZONE_IDS = ['tl', 'tml', 'tmr', 'tr', 'bl', 'bml', 'bmr', 'br'] as const
export type IceZoneId = (typeof ICE_ZONE_IDS)[number]

export const ICE_ZONE_LABELS: Record<IceZoneId, string> = {
  tl: 'Top left',
  tml: 'Top mid-left',
  tmr: 'Top mid-right',
  tr: 'Top right',
  bl: 'Bottom left',
  bml: 'Bottom mid-left',
  bmr: 'Bottom mid-right',
  br: 'Bottom right',
}

export interface IceCoverageHeatmap {
  cols: number
  rows: number
  cellSizeM: number
  maxDwell: number
  /** Per-cell dwell normalized 0–1 by max cell. */
  normalized: Float32Array
}

export interface IceCoverageResult {
  touchFraction: number
  weightedFraction: number
  /** Estimated realistic max weightedFraction for this program (see
   *  estimateCoverageCeilingFraction) — 1 when musicDurationSec wasn't provided (no rescale). */
  coverageCeilingFraction: number
  balanceScore: number
  stretchIndex: number
  pathCoverage: number
  zoneTime: Record<IceZoneId, number>
  totalDwellSec: number
  bladeWidthM: number
  heatmap: IceCoverageHeatmap
  notes: string[]
}

export interface StretchConstraints {
  minStretchIndex?: number
  minZoneFraction?: number
}

export interface StretchConstraintResult {
  ok: boolean
  failures: string[]
}

export interface IceCoverageSnapshot {
  computedAt: string
  touchFraction: number
  weightedFraction: number
  balanceScore: number
  stretchIndex: number
  pathCoverage: number
  zoneTime: Record<IceZoneId, number>
  bladeWidthM: number
  engine: string
}

interface TrajectorySample {
  x: number
  y: number
  dwellSec: number
}

function inRink(x: number, y: number): boolean {
  return Math.abs(x) <= RINK_LENGTH_M / 2 && Math.abs(y) <= RINK_WIDTH_M / 2
}

export function iceZoneAt(x: number, y: number): IceZoneId {
  const halfL = RINK_LENGTH_M / 2
  const col = x < -halfL / 2 ? 0 : x < 0 ? 1 : x < halfL / 2 ? 2 : 3
  const row = y >= 0 ? 0 : 1
  return ICE_ZONE_IDS[row * 4 + col]
}

function anchorPos(event: ProgramEvent): { x: number; y: number } | null {
  const p = event.exit?.pos ?? event.entry?.pos
  return p ?? null
}

function elementDurationSec(event: ProgramEvent): number {
  return eventDurationSec(event)
}

function sampleSegmentChain(segments: CubicSegment[], totalSec: number): TrajectorySample[] {
  if (!segments.length || totalSec <= 0) return []
  const lengths = segments.map((s) => cubicBezierLengthM(s))
  const totalLen = lengths.reduce((a, b) => a + b, 0)
  if (totalLen <= 0) return []

  const samples: TrajectorySample[] = []
  const stepsPerSeg = 12
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    const segSec = totalSec * (lengths[i] / totalLen)
    const stepDwell = segSec / (stepsPerSeg + 1)
    for (let j = 0; j <= stepsPerSeg; j++) {
      const p = cubicPoint(seg, j / stepsPerSeg)
      if (inRink(p.x, p.y)) samples.push({ x: p.x, y: p.y, dwellSec: stepDwell })
    }
  }
  return samples
}

function collectTrajectorySamples(
  events: ProgramEvent[],
  speedMps: number,
): { samples: TrajectorySample[]; pathPairs: number; connectedPairs: number } {
  const samples: TrajectorySample[] = []
  const ordered = eventsByTime(events)
  let pathPairs = 0
  let connectedPairs = 0

  for (const event of ordered) {
    const pos = anchorPos(event)
    if (pos && inRink(pos.x, pos.y)) {
      samples.push({ x: pos.x, y: pos.y, dwellSec: elementDurationSec(event) })
    }
  }

  const clips = pathConnectorClips(events, speedMps)
  connectedPairs = clips.length

  for (let i = 0; i < ordered.length - 1; i++) {
    pathPairs++
  }

  for (const clip of clips) {
    const owner = events.find((e) => e.id === clip.pathOwnerEventId)
    const segs = owner?.pathCurve?.segments
    if (!segs?.length) continue
    const leg = extractLegSegments(segs, clip.ownerEventId, clip.targetEventId, events)
    if (!leg.length) continue
    samples.push(...sampleSegmentChain(leg, clip.dur))
  }

  for (const event of events) {
    const segs = event.pathCurve?.segments
    if (!segs?.length) continue
    const alreadyInClip = clips.some((c) => c.pathOwnerEventId === event.id)
    if (alreadyInClip) continue
    const len = segs.reduce((s, seg) => s + cubicBezierLengthM(seg), 0)
    const sec = len / Math.max(speedMps, 0.1)
    samples.push(...sampleSegmentChain(segs, sec))
  }

  return { samples, pathPairs: Math.max(0, pathPairs), connectedPairs }
}

function stampDisc(
  grid: Float64Array,
  cols: number,
  rows: number,
  cellSize: number,
  x: number,
  y: number,
  radiusM: number,
  dwellSec: number,
) {
  const cx = (x + RINK_LENGTH_M / 2) / cellSize
  const cy = (y + RINK_WIDTH_M / 2) / cellSize
  const r = Math.ceil(radiusM / cellSize)
  const cx0 = Math.floor(cx)
  const cy0 = Math.floor(cy)
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const gx = cx0 + dx
      const gy = cy0 + dy
      if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) continue
      const px = (gx + 0.5) * cellSize - RINK_LENGTH_M / 2
      const py = (gy + 0.5) * cellSize - RINK_WIDTH_M / 2
      if (Math.hypot(px - x, py - y) <= radiusM) {
        grid[gy * cols + gx] += dwellSec
      }
    }
  }
}

function balanceScore(zoneFrac: Record<IceZoneId, number>): number {
  const ents = ICE_ZONE_IDS.map((z) => zoneFrac[z]).filter((p) => p > 0)
  if (ents.length <= 1) return 0
  let h = 0
  for (const p of ents) h -= p * Math.log(p)
  return h / Math.log(ICE_ZONE_IDS.length)
}

/** 90th-percentile touched-cell value, used as the heatmap's "full brightness" reference instead
 *  of the single max cell — a held spin/pose can pin one cell far above everything else, which
 *  would otherwise wash out every glide-covered cell to near-invisible. Clipped hotspots (the
 *  top ~10%) all render at full brightness rather than one outlier owning the whole scale. */
function heatmapClipValue(sortedNonzero: number[]): number {
  const idx = Math.min(sortedNonzero.length - 1, Math.floor(sortedNonzero.length * HEATMAP_CLIP_PERCENTILE))
  return sortedNonzero[idx]!
}

function buildHeatmap(grid: Float64Array, cols: number, rows: number, cellSizeM: number): IceCoverageHeatmap {
  let maxDwell = 0
  const nonzero: number[] = []
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] > maxDwell) maxDwell = grid[i]
    if (grid[i] > 0) nonzero.push(grid[i])
  }
  const normalized = new Float32Array(grid.length)
  if (nonzero.length) {
    nonzero.sort((a, b) => a - b)
    const clip = heatmapClipValue(nonzero)
    for (let i = 0; i < grid.length; i++) {
      normalized[i] = Math.min(1, grid[i] / clip)
    }
  }
  return { cols, rows, cellSizeM, maxDwell, normalized }
}

/**
 * Realistic max achievable weightedFraction for this program, as a fraction of total rink area —
 * replaces the naive assumption that 100% of the rink is reachable. Required spins (from the
 * bound compliance profile's minimum, not the coach's actual placement, so the ceiling is a
 * stable reference that doesn't shift on every edit) are near-stationary and eaten out of
 * available glide time; jumps aren't deducted since they involve real travel a flat per-element
 * duration wouldn't model well. The remaining glide time, at design speed and blade width, gives
 * a theoretical max swept area — then ROUTING_EFFICIENCY_ASSUMPTION discounts that for real
 * choreography never being a perfect space-filling curve.
 */
function estimateCoverageCeilingFraction(
  musicDurationSec: number | undefined,
  requiredSpinCount: number,
  speedMps: number,
  bladeWidthM: number,
): number {
  if (musicDurationSec == null || musicDurationSec <= 0) return 1
  const stationarySec = requiredSpinCount * ELEMENT_TYPE_DURATION_DEFAULTS.spin
  const availableGlideSec = Math.max(0, musicDurationSec - stationarySec)
  const theoreticalMaxM2 = availableGlideSec * speedMps * bladeWidthM
  const rinkArea = RINK_LENGTH_M * RINK_WIDTH_M
  return Math.min(1, (theoreticalMaxM2 * ROUTING_EFFICIENCY_ASSUMPTION) / rinkArea)
}

export function computeIceCoverage(
  events: ProgramEvent[],
  options?: {
    speedMps?: number
    bladeWidthM?: number
    cellSizeM?: number
    /** Program's music duration — enables the realistic coverage ceiling (see
     *  estimateCoverageCeilingFraction). Omit to fall back to the pre-ceiling behavior. */
    musicDurationSec?: number
    /** Required spin count from the bound compliance profile's minimum, not the coach's actual
     *  placed count — keeps the ceiling stable across edits. Defaults to 0 (no deduction) when
     *  no ruleset is bound. */
    requiredSpinCount?: number
  },
): IceCoverageResult | null {
  if (!events.length) return null

  const speedMps = options?.speedMps ?? DEFAULT_GLIDE_SPEED_MPS
  const bladeWidthM = options?.bladeWidthM ?? DEFAULT_BLADE_WIDTH_M
  const cellSizeM = options?.cellSizeM ?? DEFAULT_CELL_SIZE_M
  const radiusM = bladeWidthM / 2

  const cols = Math.ceil(RINK_LENGTH_M / cellSizeM)
  const rows = Math.ceil(RINK_WIDTH_M / cellSizeM)
  const grid = new Float64Array(cols * rows)
  const zoneDwell: Record<IceZoneId, number> = {
    tl: 0,
    tml: 0,
    tmr: 0,
    tr: 0,
    bl: 0,
    bml: 0,
    bmr: 0,
    br: 0,
  }

  const { samples, pathPairs, connectedPairs } = collectTrajectorySamples(events, speedMps)
  if (!samples.length) return null

  // Raw dwell seconds, one accumulation per sample — the real "time spent" figure. Kept separate
  // from the grid below, which stamps each sample into every cell within blade-width radius (so a
  // single sample's dwellSec is counted ~7x over when cellSize=0.5/bladeWidth=1.5) — that
  // inflation is correct for the grid's own purpose (visualizing blade sweep) but must never be
  // used as a denominator against zoneDwell's raw seconds, or fractions stop summing to 1.
  let rawDwellTotal = 0
  for (const s of samples) {
    stampDisc(grid, cols, rows, cellSizeM, s.x, s.y, radiusM, s.dwellSec)
    zoneDwell[iceZoneAt(s.x, s.y)] += s.dwellSec
    rawDwellTotal += s.dwellSec
  }

  let touched = 0
  // Per-cell dwell capped before summing, so one long hold (a spin can pin ~8s+ into a single
  // cell) can't dominate the score — a cell that clears the cap counts the same as one that
  // clears it by 10x. See weightedCoverageCapSec for how the cap itself is derived.
  const capSec = weightedCoverageCapSec(cellSizeM, speedMps)
  let weightedSum = 0
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] > 0) touched++
    weightedSum += Math.min(grid[i], capSec)
  }

  const touchFraction = touched / grid.length
  const weightedSimple = weightedSum / (capSec * grid.length)

  const zoneTime = {} as Record<IceZoneId, number>
  for (const z of ICE_ZONE_IDS) {
    zoneTime[z] = rawDwellTotal > 0 ? zoneDwell[z] / rawDwellTotal : 0
  }

  const balance = balanceScore(zoneTime)
  const coverageCeilingFraction = estimateCoverageCeilingFraction(
    options?.musicDurationSec,
    options?.requiredSpinCount ?? 0,
    speedMps,
    bladeWidthM,
  )
  const weightedOfCeiling =
    coverageCeilingFraction > 0 ? Math.min(1, weightedSimple / coverageCeilingFraction) : weightedSimple
  const stretchIndex = Math.round(100 * (0.55 * weightedOfCeiling + 0.45 * balance))

  const notes: string[] = []
  const pathCoverage = pathPairs > 0 ? connectedPairs / pathPairs : 0
  if (pathCoverage < 0.5) {
    notes.push('Draw more glide paths between elements for a fuller estimate.')
  }
  const sparse = ICE_ZONE_IDS.filter((z) => zoneTime[z] > 0 && zoneTime[z] < 0.05)
  if (sparse.length) {
    notes.push(`Sparse zones: ${sparse.map((z) => ICE_ZONE_LABELS[z]).join(', ')}`)
  }
  const leftEnd = zoneTime.tl + zoneTime.bl
  const rightEnd = zoneTime.tr + zoneTime.br
  if (leftEnd < 0.08 || rightEnd < 0.08) {
    notes.push('Low long-axis usage — one or both ends under 8% combined dwell.')
  }

  return {
    touchFraction,
    weightedFraction: weightedSimple,
    coverageCeilingFraction,
    balanceScore: balance,
    stretchIndex,
    pathCoverage,
    zoneTime,
    totalDwellSec: rawDwellTotal,
    bladeWidthM,
    heatmap: buildHeatmap(grid, cols, rows, cellSizeM),
    notes,
  }
}

export function meetsStretchConstraints(
  result: IceCoverageResult,
  constraints?: StretchConstraints,
): StretchConstraintResult {
  const failures: string[] = []
  const minStretch = constraints?.minStretchIndex ?? 0
  const minZone = constraints?.minZoneFraction ?? 0

  if (minStretch > 0 && result.stretchIndex < minStretch) {
    failures.push(`Stretch ${result.stretchIndex} below minimum ${minStretch}`)
  }
  if (minZone > 0) {
    for (const z of ICE_ZONE_IDS) {
      if (result.zoneTime[z] > 0 && result.zoneTime[z] < minZone) {
        failures.push(`${ICE_ZONE_LABELS[z]} ${(result.zoneTime[z] * 100).toFixed(0)}% < ${(minZone * 100).toFixed(0)}% floor`)
      }
    }
  }
  return { ok: failures.length === 0, failures }
}

export function buildIceCoverageSnapshot(result: IceCoverageResult): IceCoverageSnapshot {
  return {
    computedAt: new Date().toISOString(),
    touchFraction: result.touchFraction,
    weightedFraction: result.weightedFraction,
    balanceScore: result.balanceScore,
    stretchIndex: result.stretchIndex,
    pathCoverage: result.pathCoverage,
    zoneTime: { ...result.zoneTime },
    bladeWidthM: result.bladeWidthM,
    engine: ICE_COVERAGE_ENGINE,
  }
}

export function formatIceCoverageSummary(result: IceCoverageResult): string {
  return `Stretch ${result.stretchIndex} · ${(result.touchFraction * 100).toFixed(0)}% sheet touched · balance ${(result.balanceScore * 100).toFixed(0)}%`
}
