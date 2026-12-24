/**
 * The skate-through as pure maths: where the skater is, and what has been earned, at any second of
 * the program. No DOM, so it runs in a test; `skateView.ts` draws what this says.
 */

export type StopKind = 'jump' | 'spin' | 'choreo' | 'step' | 'theatrical' | 'pose'

export interface Stop {
  kind: StopKind
  code: string | null
  name: string
  x: number
  y: number
  start: number
  end: number
  /** When the skater sets off for the next stop: `end`, or sooner where the gap is too short. */
  leave: number
  /** Which drawn path leaves this stop — an index into the trace SVG. Null only at the end. */
  leg: number | null
}

export interface ScoredElement {
  code: string
  name: string
  kind: 'jump' | 'spin' | 'choreo'
  value: number
  secondHalf: boolean
  start: number
  end: number
}

export interface Performance {
  duration: number
  tes: number
  pcs: number
  tss: number
  limits: Record<ScoredElement['kind'], number>
  chapters: { label: string; start: number; end: number }[]
  elements: ScoredElement[]
  stops: Stop[]
  peaks: number[]
}

export interface Point {
  x: number
  y: number
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v)

// ── Scroll ↔ program time ─────────────────────────────────────────────────────

/** A jump lasts 1.6 s of a 3:39 program: at an even pace it would pass in one flick of the wheel.
 *  Scored elements therefore get more scroll per second than the glides between them. */
const PACE: Partial<Record<StopKind, number>> = { jump: 5, spin: 1.6 }

export interface Pacing {
  /** Program second at scroll progress `p` (0–1). */
  timeAt(p: number): number
}

export function buildPacing(perf: Performance): Pacing {
  const knots: { p: number; t: number }[] = [{ p: 0, t: 0 }]
  const advance = (t: number, pace: number): void => {
    const last = knots[knots.length - 1]
    if (t > last.t) knots.push({ p: last.p + (t - last.t) * pace, t })
  }
  for (const stop of perf.stops) {
    advance(stop.start, 1)
    advance(stop.end, PACE[stop.kind] ?? 1)
  }
  advance(perf.duration, 1)
  const total = knots[knots.length - 1].p

  return {
    timeAt(progress) {
      const p = clamp01(progress) * total
      const i = Math.max(1, knots.findIndex((k) => k.p >= p))
      const [a, b] = [knots[i - 1], knots[i]]
      return a.t + ((p - a.p) / (b.p - a.p)) * (b.t - a.t)
    },
  }
}

// ── Paths ─────────────────────────────────────────────────────────────────────

const NUMBER = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi

/** `M x y (C ×6)*n` → a flat coordinate array. Returns null for anything else. */
export function coords(d: string | null): Float64Array | null {
  const found = d?.match(NUMBER)
  if (!found || found.length < 8 || (found.length - 2) % 6 !== 0) return null
  return Float64Array.from(found, Number)
}

/** A path walked at constant speed. */
export interface Track {
  at(u: number): Point
}

const STEPS_PER_CUBIC = 24

export function buildTrack(d: string | null): Track | null {
  const c = coords(d)
  if (!c) return null
  const points: Point[] = [{ x: c[0], y: c[1] }]
  for (let i = 2; i < c.length; i += 6) {
    for (let step = 1; step <= STEPS_PER_CUBIC; step++) {
      const t = step / STEPS_PER_CUBIC
      const s = 1 - t
      const mix = (o: number): number =>
        s * s * s * c[i - 2 + o] + 3 * s * s * t * c[i + o] + 3 * s * t * t * c[i + 2 + o] + t * t * t * c[i + 4 + o]
      points.push({ x: mix(0), y: mix(1) })
    }
  }
  const lengths = [0]
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y))
  }
  const total = lengths[lengths.length - 1]

  return {
    at(u) {
      const target = clamp01(u) * total
      const i = Math.max(1, lengths.findIndex((l) => l >= target))
      const span = lengths[i] - lengths[i - 1]
      const f = span > 0 ? (target - lengths[i - 1]) / span : 0
      const [a, b] = [points[i - 1], points[i]]
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
    },
  }
}

// ── The skater ────────────────────────────────────────────────────────────────

export interface Pose extends Point {
  /** Index of the stop the skater is at, or has just left. */
  stop: number
  /** Performing the stop, or gliding to the next one. */
  gliding: boolean
  /** 0–1 through the stop, or through the glide. */
  phase: number
}

export function poseAt(perf: Performance, tracks: readonly (Track | null)[], sec: number): Pose {
  const { stops } = perf
  let i = 0
  while (i + 1 < stops.length && stops[i + 1].start <= sec) i++
  const stop = stops[i]
  const next = stops[i + 1]
  if (sec <= stop.leave || !next) {
    return { x: stop.x, y: stop.y, stop: i, gliding: false, phase: clamp01((sec - stop.start) / (stop.leave - stop.start)) }
  }
  const phase = clamp01((sec - stop.leave) / (next.start - stop.leave))
  const track = stop.leg === null ? null : tracks[stop.leg]
  return { ...(track?.at(phase) ?? { x: next.x, y: next.y }), stop: i, gliding: true, phase }
}

/** How much of the path leaving each stop has been skated, keyed by leg. */
export function legProgress(perf: Performance, sec: number): Map<number, number> {
  const progress = new Map<number, number>()
  perf.stops.forEach((stop, i) => {
    const next = perf.stops[i + 1]
    if (stop.leg === null || !next) return
    const span = next.start - stop.leave
    progress.set(stop.leg, span > 0 ? clamp01((sec - stop.leave) / span) : sec >= next.start ? 1 : 0)
  })
  return progress
}

/** Technical score so far. An element's points arrive while it is being performed. */
export function technicalScoreAt(perf: Performance, sec: number): number {
  const sum = perf.elements.reduce((acc, e) => acc + e.value * clamp01((sec - e.start) / (e.end - e.start)), 0)
  return Math.round(sum * 100) / 100
}

/** What the Design strip should be showing: the stop under way, else the one coming up. */
export function cueStop(perf: Performance, pose: Pose): { stop: Stop; upcoming: boolean } {
  // The first third of a glide still belongs to what was just landed; after that, look ahead.
  const upcoming = pose.gliding && pose.phase > 0.35 && pose.stop + 1 < perf.stops.length
  return { stop: perf.stops[pose.stop + (upcoming ? 1 : 0)], upcoming }
}
