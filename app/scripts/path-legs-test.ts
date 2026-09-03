import {
  appendPathDrawPoint,
  danglingLegTargetPoint,
  danglingOutgoingLeg,
  hitTestPathControl,
  normalizePathStorage,
  outgoingPathOwnerId,
  pathStartsAtOwner,
  repairPathLegs,
  splitPathIntoLegs,
  truncatePathToFirstTarget,
} from '../src/lib/studio/pathDraw'
import { pathConnectorClips } from '../src/lib/studio/pathTimeline'
import type { CubicSegment, ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function step(id: string, start: number, x: number, y: number): ProgramEvent {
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

const tw = step('tw', 40, 0, 0)
const ch = step('ch', 43, 5, 0)
const mo = step('mo', 46, 10, 0)

const chain: CubicSegment[] = [
  { p0: { x: 0, y: 0 }, p1: { x: 2, y: 1 }, p2: { x: 3, y: 1 }, p3: { x: 5, y: 0 } },
  { p0: { x: 5, y: 0 }, p1: { x: 7, y: 1 }, p2: { x: 8, y: 1 }, p3: { x: 10, y: 0 } },
]

tw.pathCurve = { kind: 'bezier', segments: chain }
const events = [tw, ch, mo]

assert('chain starts at Tw', pathStartsAtOwner(tw, chain))

const legs = splitPathIntoLegs('tw', chain, events)
assert('split yields two legs', legs.size === 2)
assert('Tw→Ch leg on Tw', legs.has('tw') && legs.get('tw')!.length === 1)
assert('Ch→Mo leg on Ch', legs.has('ch') && legs.get('ch')!.length === 1)

const normalized = normalizePathStorage(events)
const nTw = normalized.find((e) => e.id === 'tw')!
const nCh = normalized.find((e) => e.id === 'ch')!
assert('normalized Tw owns first leg only', nTw.pathCurve?.segments.length === 1)
assert('normalized Ch owns second leg', nCh.pathCurve?.segments.length === 1)
assert('Ch path starts at Ch', pathStartsAtOwner(nCh, nCh.pathCurve!.segments))

const clips = pathConnectorClips(normalized, 5.5)
assert(
  'timeline clip Tw→Ch',
  clips.some((c) => c.ownerEventId === 'tw' && c.targetEventId === 'ch'),
)
assert(
  'timeline clip Ch→Mo',
  clips.some((c) => c.ownerEventId === 'ch' && c.targetEventId === 'mo'),
)

const truncated = truncatePathToFirstTarget('tw', chain, events)
assert('truncate keeps first target only', truncated.length === 1)

// Intricate multi-point curve Tw→Ch (no elements between) stays one leg.
const intricate: CubicSegment[] = [
  { p0: { x: 0, y: 0 }, p1: { x: 1, y: 2 }, p2: { x: 2, y: 2 }, p3: { x: 3, y: 1 } },
  { p0: { x: 3, y: 1 }, p1: { x: 4, y: 0 }, p2: { x: 4.5, y: -0.5 }, p3: { x: 5, y: 0 } },
]
tw.pathCurve = { kind: 'bezier', segments: intricate }
const intricateEvents = [tw, ch, mo]
const intricateLegs = splitPathIntoLegs('tw', intricate, intricateEvents)
assert('intricate curve is one leg', intricateLegs.size === 1 && intricateLegs.get('tw')!.length === 2)
const intricateTrunc = truncatePathToFirstTarget('tw', intricate, intricateEvents)
assert('intricate curve not truncated mid-curve', intricateTrunc.length === 2)
const midAppend = appendPathDrawPoint(
  { eventId: 'tw', draftSegments: intricateTrunc },
  tw,
  { x: 4, y: 0.5 },
  undefined,
  intricateEvents,
)
assert('mid-curve click adds segment', midAppend.draftSegments.length === 3)
assert('mid-curve click stays on Tw', midAppend.ownerEventId === 'tw')
const intricateClips = pathConnectorClips(intricateEvents, 5.5)
assert(
  'intricate Tw→Ch is one timeline clip',
  intricateClips.filter((c) => c.ownerEventId === 'tw' && c.targetEventId === 'ch').length === 1,
)

const secondLeg = appendPathDrawPoint(
  { eventId: 'tw', draftSegments: truncated },
  tw,
  { x: 10, y: 0 },
  { point: { x: 10, y: 0 }, eventId: 'mo', role: 'exit' },
  events,
)
assert('new target starts leg on Ch not Tw', secondLeg.ownerEventId === 'ch')
assert('new leg is one segment', secondLeg.draftSegments.length === 1)

assert('outgoing on Ch after normalize', outgoingPathOwnerId('ch', normalized) === 'ch')
assert('Tw not incoming owner for Ch draw', outgoingPathOwnerId('ch', events) === null)

// Dense step sequence: zero gap or overlap must still emit a path clip.
const ro2 = step('ro2', 50, 0, 0)
const tw2 = step('tw2', 51, 3, 0)
const ch2 = step('ch2', 51, 6, 0)
const mo2 = step('mo2', 51, 9, 0) // same start as ch2 — overlapping step windows
ch2.pathCurve = {
  kind: 'bezier',
  segments: [
    { p0: { x: 6, y: 0 }, p1: { x: 7, y: 1 }, p2: { x: 8, y: 1 }, p3: { x: 9, y: 0 } },
  ],
}

const denseClips = pathConnectorClips([ro2, tw2, ch2, mo2], 5.5)
assert(
  'zero-gap Ch→Mo still gets timeline clip',
  denseClips.some((c) => c.ownerEventId === 'ch2' && c.targetEventId === 'mo2' && c.dur > 0),
)

// Endpoint drifted off Mo snap but Mo is the next movement neighbour — clip via successor fallback.
const ro3 = step('ro3', 55, 0, 0)
const tw3 = step('tw3', 56, 3, 0)
const ch3 = step('ch3', 57, 6, 0)
const mo3 = step('mo3', 59, 12, 0) // 1s gap after ch3 ends at 58
ch3.pathCurve = {
  kind: 'bezier',
  segments: [
    // p3 deliberately 2.5m from Mo anchor — beyond old snap threshold
    { p0: { x: 6, y: 0 }, p1: { x: 8, y: 2 }, p2: { x: 9, y: 2 }, p3: { x: 9.5, y: 2 } },
  ],
}
mo3.exit = { pos: { x: 12, y: 0 } }
const driftClips = pathConnectorClips([ro3, tw3, ch3, mo3], 5.5)
assert(
  'Ch→Mo clip when endpoint drifted but Mo is time successor',
  driftClips.some((c) => c.ownerEventId === 'ch3' && c.targetEventId === 'mo3'),
)

// Legacy chain on Tw: second leg to Mo even when p3 misses snap.
const tw4 = step('tw4', 60, 0, 0)
const ch4 = step('ch4', 62, 5, 0)
const mo4 = step('mo4', 64, 10, 0)
tw4.pathCurve = {
  kind: 'bezier',
  segments: [
    { p0: { x: 0, y: 0 }, p1: { x: 2, y: 1 }, p2: { x: 4, y: 1 }, p3: { x: 5, y: 0 } },
    { p0: { x: 5, y: 0 }, p1: { x: 7, y: 2 }, p2: { x: 8, y: 2 }, p3: { x: 8.5, y: 2 } },
  ],
}
const chainClips = pathConnectorClips([tw4, ch4, mo4], 5.5)
assert(
  'chained Tw→Ch→Mo on Tw yields both clips',
  chainClips.some((c) => c.ownerEventId === 'tw4' && c.targetEventId === 'ch4') &&
    chainClips.some((c) => c.ownerEventId === 'ch4' && c.targetEventId === 'mo4'),
)

// Stale: Ch→Mo geometry lives on Tw chain, endpoint drifted — repair on load.
const tw5 = step('tw5', 70, 0, 0)
const ch5 = step('ch5', 72, 5, 0)
const mo5 = step('mo5', 74, 10, 0)
tw5.pathCurve = {
  kind: 'bezier',
  segments: [
    { p0: { x: 0, y: 0 }, p1: { x: 2, y: 1 }, p2: { x: 4, y: 1 }, p3: { x: 5, y: 0 } },
    { p0: { x: 5, y: 0 }, p1: { x: 7, y: 2 }, p2: { x: 8, y: 2 }, p3: { x: 8.5, y: 2 } },
  ],
}
const repaired = repairPathLegs([tw5, ch5, mo5])
const repairedClips = pathConnectorClips(repaired, 5.5)
assert(
  'repairPathLegs restores Ch→Mo clip from stale Tw storage',
  repairedClips.some((c) => c.ownerEventId === 'ch5' && c.targetEventId === 'mo5'),
)

// Neighbours without drawn paths must not get auto straight-line legs.
const tw6 = step('tw6', 80, 0, 0)
const ch6 = step('ch6', 82, 5, 0)
const mo6 = step('mo6', 84, 10, 0)
const noAuto = repairPathLegs([tw6, ch6, mo6])
assert('repair does not auto-draw Tw→Ch', !noAuto.find((e) => e.id === 'tw6')?.pathCurve?.segments?.length)
assert('repair does not auto-draw Ch→Mo', !noAuto.find((e) => e.id === 'ch6')?.pathCurve?.segments?.length)

// Path drawn ahead of any placed element (coach's "anchor, draw, place next" flow)
// must survive normalize — not be wiped just because nothing exists to snap onto yet.
const tw7 = step('tw7', 90, 0, 0)
tw7.pathCurve = {
  kind: 'bezier',
  segments: [{ p0: { x: 0, y: 0 }, p1: { x: 2, y: 1 }, p2: { x: 3, y: 1 }, p3: { x: 5, y: 0 } }],
}
const drawnAhead = normalizePathStorage([tw7])
assert(
  'path drawn into empty space survives normalize (no successor placed yet)',
  drawnAhead.find((e) => e.id === 'tw7')?.pathCurve?.segments?.length === 1,
)

// That same drawn-ahead leg must read as "dangling" — waiting for a target — so the
// rink can show it, not silently treat it as a resolved path.
assert('drawn-ahead leg reports as dangling', danglingOutgoingLeg(tw7, [tw7]) != null)

// A newly staged element should default to landing right on that dangling tip.
const tw7TargetPoint = danglingLegTargetPoint([tw7])
assert(
  'dangling leg exposes its tip as the staging target',
  tw7TargetPoint != null && tw7TargetPoint.x === 5 && tw7TargetPoint.y === 0,
)

// Once the next element lands nearby, repair harvests the preserved leg onto it.
const ch7 = step('ch7', 92, 6, 1.5)
const recovered = repairPathLegs([tw7, ch7])
const recoveredClips = pathConnectorClips(recovered, 5.5)
assert(
  'path recovered once the next element is placed nearby',
  recoveredClips.some((c) => c.ownerEventId === 'tw7' && c.targetEventId === 'ch7'),
)
assert(
  'leg is no longer dangling once its target is placed and resolved',
  danglingOutgoingLeg(recovered.find((e) => e.id === 'tw7')!, recovered) === null,
)
assert('no dangling target once resolved', danglingLegTargetPoint(recovered) === null)

// A leg that already has a placed successor it doesn't reach stays stale (unchanged).
const tw8 = step('tw8', 100, 0, 0)
const ch8 = step('ch8', 102, 5, 0)
tw8.pathCurve = {
  kind: 'bezier',
  segments: [{ p0: { x: 0, y: 0 }, p1: { x: 2, y: 5 }, p2: { x: 3, y: 5 }, p3: { x: 5, y: 8 } }],
}
const staleUnreached = normalizePathStorage([tw8, ch8])
assert(
  'leg with a placed but unreached successor still gets cleared',
  !staleUnreached.find((e) => e.id === 'tw8')?.pathCurve?.segments?.length,
)

// Bend handle closer than endpoint wins hit test.
const bendHit = hitTestPathControl(
  [
    {
      p0: { x: 0, y: 0 },
      p1: { x: 2, y: 0.2 },
      p2: { x: 4, y: 0.2 },
      p3: { x: 5, y: 0 },
    },
  ],
  { x: 2.05, y: 0.15 },
)
assert('hit test prefers closer bend handle', bendHit?.which === 'p1')

if (failed) {
  console.error(`[ERROR]: ${failed} path legs test(s) failed`)
  process.exit(1)
}

console.log('[OK]: path legs tests passed')
