/**
 * Freehand stroke smoothing: simplify raw pointer samples (Ramer-Douglas-Peucker), then fit a
 * small number of cubic Bézier segments to them (Schneider's least-squares fit — the standard
 * technique for turning a noisy mouse/pen stroke into smooth curves; Inkscape and Paper.js use
 * the same approach). Pure and framework-free, mirrors the style of pathMetrics.ts.
 */

import { cubicPoint } from './pathMetrics'
import type { CubicSegment, Point } from '../types'

export const FREEHAND_SIMPLIFY_TOLERANCE_M = 0.12
export const FREEHAND_FIT_ERROR_M = 0.25

const MAX_REPARAMETERIZE_ITERATIONS = 4

function sub(a: Point, b: Point): Point {
  return { x: a.x - b.x, y: a.y - b.y }
}
function add(a: Point, b: Point): Point {
  return { x: a.x + b.x, y: a.y + b.y }
}
function scale(a: Point, s: number): Point {
  return { x: a.x * s, y: a.y * s }
}
function dot(a: Point, b: Point): number {
  return a.x * b.x + a.y * b.y
}
function len(a: Point): number {
  return Math.hypot(a.x, a.y)
}
function unit(a: Point): Point {
  const l = len(a)
  return l < 1e-9 ? { x: 0, y: 0 } : scale(a, 1 / l)
}
function nonZeroUnit(v: Point, fallback: Point): Point {
  const u = unit(v)
  return u.x === 0 && u.y === 0 ? fallback : u
}

function perpendicularDistance(p: Point, a: Point, b: Point): number {
  const ab = sub(b, a)
  const abLen = len(ab)
  if (abLen < 1e-9) return len(sub(p, a))
  const t = dot(sub(p, a), ab) / (abLen * abLen)
  const proj = add(a, scale(ab, t))
  return len(sub(p, proj))
}

/** Douglas-Peucker polyline simplification — collapses near-collinear runs, keeps real corners. */
export function simplifyRDP(points: Point[], toleranceM: number): Point[] {
  if (points.length < 3) return points
  const first = points[0]
  const last = points[points.length - 1]
  let maxDist = 0
  let index = 0
  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDistance(points[i], first, last)
    if (d > maxDist) {
      maxDist = d
      index = i
    }
  }
  if (maxDist > toleranceM) {
    const left = simplifyRDP(points.slice(0, index + 1), toleranceM)
    const right = simplifyRDP(points.slice(index), toleranceM)
    return [...left.slice(0, -1), ...right]
  }
  return [first, last]
}

function bezierBasis(u: number): [number, number, number, number] {
  const t = 1 - u
  return [t * t * t, 3 * u * t * t, 3 * u * u * t, u * u * u]
}

function derivative(bez: CubicSegment, t: number): Point {
  const mt = 1 - t
  return add(
    add(scale(sub(bez.p1, bez.p0), 3 * mt * mt), scale(sub(bez.p2, bez.p1), 6 * mt * t)),
    scale(sub(bez.p3, bez.p2), 3 * t * t),
  )
}

function secondDerivative(bez: CubicSegment, t: number): Point {
  const mt = 1 - t
  const term1 = scale(sub(add(bez.p2, bez.p0), scale(bez.p1, 2)), 6 * mt)
  const term2 = scale(sub(add(bez.p3, bez.p1), scale(bez.p2, 2)), 6 * t)
  return add(term1, term2)
}

function chordLengthParameterize(points: Point[], first: number, last: number): number[] {
  const u: number[] = [0]
  for (let i = first + 1; i <= last; i++) {
    u.push(u[u.length - 1] + len(sub(points[i], points[i - 1])))
  }
  const total = u[u.length - 1]
  return total > 0 ? u.map((v) => v / total) : u.map((_, idx) => idx / Math.max(1, u.length - 1))
}

/** Least-squares fit of one cubic Bézier through points[first..last] given fixed end tangents. */
function generateBezier(
  points: Point[],
  first: number,
  last: number,
  uPrime: number[],
  leftTangent: Point,
  rightTangent: Point,
): CubicSegment {
  const nPts = last - first + 1
  let c00 = 0
  let c01 = 0
  let c11 = 0
  let x0 = 0
  let x1 = 0

  for (let i = 0; i < nPts; i++) {
    const u = uPrime[i]
    const [b0, b1, b2, b3] = bezierBasis(u)
    const a0 = scale(leftTangent, b1)
    const a1 = scale(rightTangent, b2)
    c00 += dot(a0, a0)
    c01 += dot(a0, a1)
    c11 += dot(a1, a1)

    const known = add(scale(points[first], b0 + b1), scale(points[last], b2 + b3))
    const tmp = sub(points[first + i], known)
    x0 += dot(a0, tmp)
    x1 += dot(a1, tmp)
  }

  const detC0C1 = c00 * c11 - c01 * c01
  const detC0X = c00 * x1 - c01 * x0
  const detXC1 = x0 * c11 - x1 * c01

  const alphaL = detC0C1 !== 0 ? detXC1 / detC0C1 : 0
  const alphaR = detC0C1 !== 0 ? detC0X / detC0C1 : 0

  const segLength = len(sub(points[last], points[first]))
  const epsilon = 1e-6 * (segLength || 1)

  if (
    !Number.isFinite(alphaL) ||
    !Number.isFinite(alphaR) ||
    alphaL < epsilon ||
    alphaR < epsilon
  ) {
    const dist = segLength / 3
    return {
      p0: points[first],
      p1: add(points[first], scale(leftTangent, dist)),
      p2: add(points[last], scale(rightTangent, dist)),
      p3: points[last],
    }
  }

  return {
    p0: points[first],
    p1: add(points[first], scale(leftTangent, alphaL)),
    p2: add(points[last], scale(rightTangent, alphaR)),
    p3: points[last],
  }
}

function computeMaxError(
  points: Point[],
  first: number,
  last: number,
  bez: CubicSegment,
  u: number[],
): { maxError: number; splitPoint: number } {
  let maxDist = 0
  let splitPoint = Math.floor((first + last) / 2)
  for (let i = first + 1; i < last; i++) {
    const p = cubicPoint(bez, u[i - first])
    const dist = len(sub(p, points[i]))
    if (dist > maxDist) {
      maxDist = dist
      splitPoint = i
    }
  }
  return { maxError: maxDist, splitPoint }
}

function newtonRaphsonRootFind(bez: CubicSegment, point: Point, u: number): number {
  const d = sub(cubicPoint(bez, u), point)
  const qPrime = derivative(bez, u)
  const qPrimePrime = secondDerivative(bez, u)
  const denominator = dot(qPrime, qPrime) + dot(d, qPrimePrime)
  if (Math.abs(denominator) < 1e-12) return u
  const next = u - dot(d, qPrime) / denominator
  return Math.min(1, Math.max(0, next))
}

function reparameterize(
  points: Point[],
  first: number,
  last: number,
  u: number[],
  bez: CubicSegment,
): number[] {
  const result: number[] = []
  for (let i = first; i <= last; i++) {
    result.push(newtonRaphsonRootFind(bez, points[i], u[i - first]))
  }
  return result
}

function computeCenterTangent(points: Point[], center: number): Point {
  const v1 = sub(points[center - 1], points[center])
  const v2 = sub(points[center], points[center + 1])
  return unit(add(v1, v2))
}

function fitCubic(
  points: Point[],
  first: number,
  last: number,
  leftTangent: Point,
  rightTangent: Point,
  error: number,
): CubicSegment[] {
  const nPts = last - first + 1
  if (nPts === 2) {
    const dist = len(sub(points[last], points[first])) / 3
    return [
      {
        p0: points[first],
        p1: add(points[first], scale(leftTangent, dist)),
        p2: add(points[last], scale(rightTangent, dist)),
        p3: points[last],
      },
    ]
  }

  let u = chordLengthParameterize(points, first, last)
  let bez = generateBezier(points, first, last, u, leftTangent, rightTangent)
  let { maxError, splitPoint } = computeMaxError(points, first, last, bez, u)
  if (maxError < error) return [bez]

  for (let i = 0; i < MAX_REPARAMETERIZE_ITERATIONS; i++) {
    const uPrime = reparameterize(points, first, last, u, bez)
    bez = generateBezier(points, first, last, uPrime, leftTangent, rightTangent)
    const result = computeMaxError(points, first, last, bez, uPrime)
    maxError = result.maxError
    splitPoint = result.splitPoint
    u = uPrime
    if (maxError < error) return [bez]
  }

  const centerTangent = computeCenterTangent(points, splitPoint)
  const leftHalf = fitCubic(points, first, splitPoint, leftTangent, centerTangent, error)
  const rightHalf = fitCubic(points, splitPoint, last, scale(centerTangent, -1), rightTangent, error)
  return [...leftHalf, ...rightHalf]
}

export interface FitTangents {
  /** Outward direction of travel at the first point (unit vector, not required to be normalized). */
  start?: Point
  /** Outward direction of travel at the last point (unit vector, not required to be normalized). */
  end?: Point
}

/** Fit a small number of cubic Béziers through points, within errorToleranceM of every point. */
export function fitCubicBezierPath(
  points: Point[],
  errorToleranceM: number,
  tangents?: FitTangents,
): CubicSegment[] {
  if (points.length < 2) return []
  const chordFallback = nonZeroUnit(sub(points[points.length - 1], points[0]), { x: 1, y: 0 })
  const leftTangent = tangents?.start
    ? nonZeroUnit(tangents.start, chordFallback)
    : nonZeroUnit(sub(points[1], points[0]), chordFallback)
  // Fit convention (matches tangentHandles in pathDraw.ts): p2 sits behind p3 opposite the
  // outward end-facing direction, so the internal "right tangent" is the negated end direction.
  const rightTangent = tangents?.end
    ? nonZeroUnit(scale(tangents.end, -1), scale(chordFallback, -1))
    : nonZeroUnit(sub(points[points.length - 2], points[points.length - 1]), scale(chordFallback, -1))
  return fitCubic(points, 0, points.length - 1, leftTangent, rightTangent, errorToleranceM)
}

export interface FreehandFitOptions extends FitTangents {
  simplifyToleranceM?: number
  errorToleranceM?: number
}

/**
 * Fit a freehand-drawn stroke into smooth Bézier segments. The fitted curve's endpoints are
 * pinned to p0/p3 (the real anchor positions) rather than wherever the pointer happened to land.
 * `start`/`end` are outward direction-of-travel unit vectors (the caller derives them from either
 * a facing angle or an in-progress segment's outbound tangent, same as tangentHandles does) so the
 * result looks continuous with adjacent click-drawn segments.
 */
export function fitFreehandStroke(
  rawPoints: Point[],
  p0: Point,
  p3: Point,
  opts: FreehandFitOptions = {},
): CubicSegment[] {
  const simplifyToleranceM = opts.simplifyToleranceM ?? FREEHAND_SIMPLIFY_TOLERANCE_M
  const errorToleranceM = opts.errorToleranceM ?? FREEHAND_FIT_ERROR_M

  const pinned = [p0, ...rawPoints.slice(1, -1), p3]
  const simplified = simplifyRDP(pinned, simplifyToleranceM)
  const points = simplified.length >= 2 ? simplified : [p0, p3]

  return fitCubicBezierPath(points, errorToleranceM, { start: opts.start, end: opts.end })
}
