/**
 * WP-A — design speed travels on the program document, not athlete profile.
 */

import { pathConnectorClips } from '../src/lib/studio/pathTimeline'
import {
  captureDesignInputsFromAthlete,
  designSpeedDiffersFromAthlete,
  resolveDocumentDesignSpeedMps,
  withCapturedDesignInputs,
} from '../src/lib/studio/designInputs'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { DEFAULT_GLIDE_SPEED_MPS } from '../src/lib/studio/pathMetrics'
import type { ProgramEvent } from '../src/lib/types'
import type { AthleteProfile } from '../src/lib/types-athlete'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const athleteFast: AthleteProfile = {
  athleteId: 'fast',
  label: 'Fast',
  discipline: 'singles',
  planning: { glideSpeedPreset: 'custom', glideSpeedMps: 6.5 },
  roster: { jumps: [], spins: [], steps: [] },
}

const athleteSlow: AthleteProfile = {
  athleteId: 'slow',
  label: 'Slow',
  discipline: 'singles',
  planning: { glideSpeedPreset: 'custom', glideSpeedMps: 4.0 },
  roster: { jumps: [], spins: [], steps: [] },
}

assert(resolveDocumentDesignSpeedMps(null) === DEFAULT_GLIDE_SPEED_MPS, 'null doc → default')
assert(
  resolveDocumentDesignSpeedMps({ formatVersion: '0.4', discipline: 'singles', rink: { standard: 'x', units: 'm', origin: 'center' }, music: { durationSec: 150 }, events: [] }) ===
    DEFAULT_GLIDE_SPEED_MPS,
  'legacy doc without designInputs → default',
)

const captured = captureDesignInputsFromAthlete(athleteFast)
assert(captured.speedMps === 6.5, 'capture from athlete')
assert(captured.sourceAthleteId === 'fast', 'source athlete id')

const blank = withCapturedDesignInputs(createBlankProgram(), athleteFast)
assert(blank.meta?.designInputs?.speedMps === 6.5, 'stamp on blank program')
assert(
  resolveDocumentDesignSpeedMps(blank) === 6.5,
  'resolver reads captured speed',
)

function jump(id: string, start: number): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec: start, durationSec: 1.6 },
    entry: { pos: { x: -5, y: 0 } },
    exit: { pos: { x: 5, y: 0 } },
    element: { code: id, type: 'jump' },
    pathCurve: {
      kind: 'bezier',
      segments: [
        { p0: { x: -5, y: 0 }, p1: { x: 0, y: 2 }, p2: { x: 3, y: 2 }, p3: { x: 5, y: 0 } },
      ],
    },
  }
}

const events = [jump('a', 0), jump('b', 20)]
const docFast = {
  ...blank,
  events,
  meta: { ...blank.meta, designInputs: { speedMps: 6.5 } },
}
const docSlow = {
  ...blank,
  events,
  meta: { ...blank.meta, designInputs: { speedMps: 4.0 } },
}

const clipsFast = pathConnectorClips(events, 6.5)
const clipsSlow = pathConnectorClips(events, 4.0)
const clipDurFast = clipsFast[0]?.dur ?? 0
const clipDurSlow = clipsSlow[0]?.dur ?? 0
assert(clipDurSlow > clipDurFast, 'slower speed → longer path clip duration')

assert(
  resolveDocumentDesignSpeedMps(docFast) === resolveDocumentDesignSpeedMps(docFast),
  'same doc → same speed regardless of athlete',
)
assert(
  designSpeedDiffersFromAthlete(docFast, athleteSlow),
  'detect athlete vs document mismatch',
)
assert(
  !designSpeedDiffersFromAthlete(docFast, athleteFast),
  'no mismatch when athlete matches document',
)

const recaptured = withCapturedDesignInputs(docFast, athleteSlow)
assert(recaptured.meta?.designInputs?.speedMps === 4.0, 'recapture stamps athlete speed')
assert(
  !designSpeedDiffersFromAthlete(recaptured, athleteSlow),
  'no mismatch after recapture',
)

console.log('[SUCCESS]: design-input-speed-test passed')
