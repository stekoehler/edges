/**
 * Path snap radius — one radius governs every "is this point on that element?" decision.
 *
 * Regression: a multi-point path between two elements used to be silently truncated when
 * its arc passed near an unrelated element, because the save-time radius (1.75 m) and the
 * leg-target radius (2.8 m) were both wider than the radius that snapped while drawing
 * (1.4 m). A waypoint drawn as free — no snap, no highlight — was reinterpreted as a link.
 *
 * Run: npx vite-node scripts/path-snap-radius-test.ts
 */
import {
  appendBezierSegment,
  collectSnapAnchorsWithOwners,
  snapToAnchorsWithOwners,
  snappedLegTarget,
  splitPathIntoLegs,
  truncatePathToFirstTarget,
} from '../src/lib/studio/pathDraw'
import {
  getPathSnapRadiusM,
  PATH_SNAP_RADIUS_DEFAULT_M,
  resetPathSnapRadiusM,
  setPathSnapRadiusM,
  snapPathSnapRadius,
  PATH_SNAP_RADIUS_MAX_M,
  PATH_SNAP_RADIUS_MIN_M,
} from '../src/lib/studio/pathSnapRadius'
import type { CubicSegment, ProgramEvent } from '../src/lib/types'

let failed = 0
function check(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL]: ${msg}`)
    failed++
  }
}

function el(id: string, start: number, x: number, y: number): ProgramEvent {
  return {
    id,
    kind: 'step',
    label: id,
    time: { startSec: start, durationSec: 1 },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
    element: { code: id, type: 'step_turn' },
  }
}

resetPathSnapRadiusM()
check(getPathSnapRadiusM() === PATH_SNAP_RADIUS_DEFAULT_M, 'default radius is the shipped 1.4 m')

// --- clamping -------------------------------------------------------------
check(snapPathSnapRadius(99) === PATH_SNAP_RADIUS_MAX_M, 'clamps above max')
check(snapPathSnapRadius(0) === PATH_SNAP_RADIUS_MIN_M, 'clamps below min')
check(snapPathSnapRadius(1.44) === 1.4, 'quantizes to stepper precision')
check(snapPathSnapRadius(Number.NaN) === PATH_SNAP_RADIUS_DEFAULT_M, 'NaN falls back to default')

// --- the original bug -----------------------------------------------------
// A -> B is the intended path. C sits near the arc but is not part of it.
const A = el('A', 10, -10, 0)
const C = el('C', 13, 0, -5)
const B = el('B', 16, 10, 0)
const events = [A, C, B]

function drawSwoop(): CubicSegment[] {
  let draft: CubicSegment[] = []
  for (const pt of [
    { x: -5, y: -4 },
    { x: 0, y: -5.5 }, // 0.5 m from C — genuinely on top of it
    { x: 5, y: -4 },
    { x: 10, y: 0 },
  ]) {
    draft = appendBezierSegment(draft, A.exit!.pos, pt)
  }
  return draft
}

// At the default radius a point 0.5 m away really is on C, so truncating is correct.
resetPathSnapRadiusM()
const draft = drawSwoop()
const tight = truncatePathToFirstTarget('A', draft, events)
check(tight.length === 2, 'default radius: a point 0.5 m from C still ends the leg at C')

// Lowering the radius below the miss distance lets the arc route past C.
setPathSnapRadiusM(0.4)
const loose = truncatePathToFirstTarget('A', draft, events)
check(loose.length === draft.length, 'small radius: full 4-segment path survives past C')
const legs = splitPathIntoLegs('A', draft, events)
check(legs.size === 1, 'small radius: stored as a single A->B leg, not split at C')
check(snappedLegTarget('A', draft, events)?.id === 'B', 'small radius: leg target is B, not C')

// --- radius consistency: the actual defect --------------------------------
// Any distance that does not snap while drawing must not link at save time either.
for (const radius of [0.6, 1.0, 1.4, 2.0, 2.8]) {
  setPathSnapRadiusM(radius)
  const r = getPathSnapRadiusM()
  for (const d of [r * 0.5, r * 0.9, r * 1.05, r * 1.3, r * 2]) {
    const probe = el('P', 13, 0, 0)
    const near = [A, probe, B]
    const pt = { x: 0, y: d }

    const anchors = collectSnapAnchorsWithOwners(near, 'A')
    const didSnap = snapToAnchorsWithOwners(pt, anchors).snapped != null

    let seg: CubicSegment[] = []
    seg = appendBezierSegment(seg, A.exit!.pos, pt)
    seg = appendBezierSegment(seg, A.exit!.pos, { x: 10, y: 0 })
    const truncates = truncatePathToFirstTarget('A', seg, near).length < seg.length
    const links = snappedLegTarget('A', [seg[0]], near) != null

    check(
      didSnap === truncates && didSnap === links,
      `radius ${r} m at ${d.toFixed(2)} m: snap=${didSnap} truncate=${truncates} link=${links} — must agree`,
    )
  }
}

resetPathSnapRadiusM()

if (failed) {
  console.error(`[ERROR]: path-snap-radius-test failed (${failed})`)
  process.exit(1)
}
console.log('[SUCCESS]: path-snap-radius-test passed')
