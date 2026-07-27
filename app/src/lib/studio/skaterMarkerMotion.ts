/** Phase-synced accent transforms for the live skater pin. */

import type { SkaterPlaybackAccent } from './skaterTrajectory'

export const HOP_PX = 7
export const HOP_MAX_SEC = 0.45
export const HOP_MAX_FRACTION = 0.35

export const SPIN_SEC_PER_TURN = 2
export const SPIN_MIN_TURNS = 0.5
export const SPIN_MAX_TURNS = 2

export const PULSE_AMP = 0.06

export const GLIDE_PULSE_AMP = 0.035

export interface SkaterMarkerMotion {
  translateY: number
  scale: number
  initialRotateDeg: number
}

export const SKATER_MARKER_IDENTITY_MOTION: SkaterMarkerMotion = {
  translateY: 0,
  scale: 1,
  initialRotateDeg: 0,
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v))
}

function spinTurnsForDuration(segmentDurationSec: number): number {
  const raw = segmentDurationSec / SPIN_SEC_PER_TURN
  return Math.max(SPIN_MIN_TURNS, Math.min(SPIN_MAX_TURNS, raw))
}

function hopWindowFraction(segmentDurationSec: number): number {
  const dur = Math.max(segmentDurationSec, 1e-6)
  return Math.min(HOP_MAX_FRACTION, HOP_MAX_SEC / dur)
}

export function skaterMarkerMotionTransform(
  accent: SkaterPlaybackAccent,
  phase: number,
  segmentDurationSec: number,
): SkaterMarkerMotion {
  const p = clamp01(phase)

  switch (accent) {
    case 'hop': {
      const hopWindow = hopWindowFraction(segmentDurationSec)
      const hopPhase = hopWindow > 0 ? Math.min(1, p / hopWindow) : 1
      const lift = hopPhase < 1 ? Math.sin(hopPhase * Math.PI) * HOP_PX : 0
      return { translateY: -lift, scale: 1, initialRotateDeg: 0 }
    }
    case 'spin': {
      const turns = spinTurnsForDuration(segmentDurationSec)
      return { translateY: 0, scale: 1, initialRotateDeg: p * 360 * turns }
    }
    case 'pulse': {
      // One inhale-exhale over the full element slot (phase 0 → 1).
      const scale = 1 + PULSE_AMP * Math.sin(p * Math.PI)
      return { translateY: 0, scale, initialRotateDeg: 0 }
    }
    case 'glide': {
      const scale = 1 + GLIDE_PULSE_AMP * Math.sin(p * Math.PI)
      return { translateY: 0, scale, initialRotateDeg: 0 }
    }
  }
}
