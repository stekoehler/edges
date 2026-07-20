/** Annotation duration + timeline span rules. */

import {
  annotationAtSec,
  annotationDurationSec,
  annotationEndSec,
  ANNOTATION_MIN_DURATION_SEC,
  buildAnnotationMarkers,
} from '../src/lib/studio/annotations'
import type { Annotation, ProgramEvent } from '../src/lib/types'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

function assertNear(a: number, b: number, msg: string, eps = 1e-6) {
  if (Math.abs(a - b) > eps) throw new Error(`${msg}: ${a} !== ${b}`)
}

const event = (id: string, start: number, dur: number): ProgramEvent => ({
  id,
  kind: 'element',
  label: id,
  time: { startSec: start, durationSec: dur },
  entry: { pos: { x: 0, y: 0 } },
  exit: { pos: { x: 0, y: 0 } },
  element: { code: id, type: 'jump' },
})

assert(ANNOTATION_MIN_DURATION_SEC === 1, 'min note span 1s')

const linked: Annotation = {
  id: 'a1',
  role: 'coach_cue',
  body: 'Hold the edge',
  anchor: { eventId: 'e1', atSec: 10 },
}
const events = [event('e1', 10, 3.2)]

assertNear(annotationDurationSec(linked, events), 3.2, 'linked note spans element')
assertNear(annotationEndSec(linked, events), 13.2, 'end = start + span')

const unlinked: Annotation = {
  id: 'a2',
  role: 'coach_cue',
  body: 'Cue',
  anchor: { atSec: 5 },
}
assert(annotationDurationSec(unlinked, events) === 1, 'unlinked default 1s')

const explicit: Annotation = {
  id: 'a3',
  role: 'coach_cue',
  body: 'Short',
  anchor: { eventId: 'e1', atSec: 10, durationSec: 2 },
}
assert(annotationDurationSec(explicit, events) === 2, 'explicit override')

const tiny: Annotation = {
  id: 'a4',
  role: 'coach_cue',
  body: 'Tiny',
  anchor: { atSec: 0, durationSec: 0.2 },
}
assert(annotationDurationSec(tiny, events) === 1, 'clamp explicit to min 1s')

const clips = buildAnnotationMarkers([linked, unlinked], events)
const linkedClip = clips.find((c) => c.id === 'a1')
const unlinkedClip = clips.find((c) => c.id === 'a2')
assert(linkedClip != null && unlinkedClip != null, 'marker clips built')
assertNear(linkedClip!.dur, 3.2, 'marker clip carries duration')
assert(unlinkedClip!.dur === 1, 'unlinked marker clip 1s')

console.log('[SUCCESS]: annotation-duration-test passed')
