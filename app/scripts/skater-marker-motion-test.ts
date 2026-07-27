/** Skater pin accent motion — phase transforms + playback context accents. */

import {
  skaterAccentForEvent,
  skaterPlaybackContextAtSec,
} from '../src/lib/studio/skaterTrajectory'
import {
  GLIDE_PULSE_AMP,
  HOP_PX,
  PULSE_AMP,
  skaterMarkerMotionTransform,
} from '../src/lib/studio/skaterMarkerMotion'
import type { ProgramEvent } from '../src/lib/types'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

function jump(id: string, start: number, x: number, y: number, dur = 1.6): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec: start, durationSec: dur },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
    element: { code: id, type: 'jump' },
  }
}

function spin(id: string, start: number, x: number, y: number, dur = 3): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec: start, durationSec: dur },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
    element: { code: 'CSSp4', type: 'spin' },
  }
}

function step(id: string, start: number, x: number, y: number, dur = 1): ProgramEvent {
  return {
    id,
    kind: 'step',
    label: id,
    time: { startSec: start, durationSec: dur },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
    element: { code: id, type: 'step_turn' },
  }
}

assert(skaterAccentForEvent(jump('j', 0, 0, 0)) === 'hop', 'jump accent')
assert(skaterAccentForEvent(spin('s', 0, 0, 0)) === 'spin', 'spin accent')
assert(skaterAccentForEvent(step('st', 0, 0, 0)) === 'pulse', 'step accent')

const hopMid = skaterMarkerMotionTransform('hop', 0.08, 1.6)
const hopPeak = skaterMarkerMotionTransform('hop', 0.14, 1.6)
const hopLanded = skaterMarkerMotionTransform('hop', 0.5, 1.6)
assert(hopMid.translateY >= hopPeak.translateY, 'hop rises toward peak')
assert(hopPeak.translateY < 0, 'hop lifts pin upward')
assert(Math.abs(hopPeak.translateY) >= HOP_PX * 0.95, 'hop peak near HOP_PX')
assert(hopLanded.translateY === 0, 'hop landed after window')

const spinEnd = skaterMarkerMotionTransform('spin', 1, 4)
assert(Math.abs(spinEnd.initialRotateDeg - 720) < 1, '4s spin = 2 turns at phase 1')

const pulseStart = skaterMarkerMotionTransform('pulse', 0, 2)
const pulsePeak = skaterMarkerMotionTransform('pulse', 0.5, 2)
const pulseEnd = skaterMarkerMotionTransform('pulse', 1, 2)
assert(pulseStart.scale === 1, 'pulse starts at rest')
assert(pulsePeak.scale > 1, 'pulse peaks mid-element')
assert(pulseEnd.scale === 1, 'pulse ends at rest')

const pulseMid = skaterMarkerMotionTransform('pulse', 0.25, 2)
const glideMid = skaterMarkerMotionTransform('glide', 0.25, 2)
assert(Math.abs(pulseMid.scale - 1) > Math.abs(glideMid.scale - 1), 'glide pulse lighter than hold')

const e1 = jump('e1', 0, -5, 2)
const e2 = jump('e2', 4, 5, -2)
const midJump = skaterPlaybackContextAtSec([e1, e2], 0.8)
assert(midJump?.accent === 'hop', 'mid jump hold accent')
assert(midJump != null && midJump.phase > 0.4 && midJump.phase < 0.6, 'mid jump phase')

const glideCtx = skaterPlaybackContextAtSec([e1, e2], 2.5)
assert(glideCtx?.accent === 'glide', 'glide accent between elements')

const spinCtx = skaterPlaybackContextAtSec([spin('sp', 0, 0, 0)], 1.5)
assert(spinCtx?.accent === 'spin', 'spin hold accent')

const stepCtx = skaterPlaybackContextAtSec([step('ro', 0, 0, 0)], 0.5)
assert(stepCtx?.accent === 'pulse', 'step hold accent')

console.log('[SUCCESS]: skater-marker-motion-test passed')
