/**
 * CI — beatMap offset math + tempo segment fitting.
 * Usage (from app/): npx vite-node scripts/beat-map-tier1-test.ts
 */
import { beatAtSec, nudgeSecByBeats, secAtBeat, snapSecToBeat } from '../src/lib/music/beatMap'
import { fitTempoSegments } from '../src/lib/music/beatMapFit'
import type { BeatMapEntry } from '../src/lib/music/types'

function fail(error: string) {
  process.stdout.write(JSON.stringify({ ok: false, error }) + '\n')
  process.exit(1)
}

const offsetMap: BeatMapEntry[] = [
  { atSec: 0, bpm: 120, beatsPerBar: 4, beatOffsetSec: 0.5 },
]

const beatAtOne = beatAtSec(1.0, offsetMap)
if (Math.abs(beatAtOne - 1) > 0.02) {
  fail(`beatAtSec with offset expected ~1 beat at 1.0s, got ${beatAtOne}`)
}

const secBeatZero = secAtBeat(0, offsetMap)
if (Math.abs(secBeatZero - 0.5) > 0.001) {
  fail(`secAtBeat(0) expected 0.5, got ${secBeatZero}`)
}

const roundTrip = secAtBeat(beatAtSec(45, offsetMap), offsetMap)
if (Math.abs(roundTrip - 45) > 0.02) {
  fail(`offset round-trip drift at 45s: ${roundTrip}`)
}

const snapped = snapSecToBeat(1.03, offsetMap)
if (Math.abs(snapped - 1.0) > 0.02) {
  fail(`snap with offset expected ~1.0, got ${snapped}`)
}

const multiSegment: BeatMapEntry[] = [
  { atSec: 0, bpm: 92, beatsPerBar: 4, beatOffsetSec: 0 },
  { atSec: 84, bpm: 120, beatsPerBar: 4 },
]
const atBoundary = beatAtSec(84, multiSegment)
const backBoundary = secAtBeat(atBoundary, multiSegment)
if (Math.abs(backBoundary - 84) > 0.05) {
  fail(`multi-segment round-trip at boundary failed: ${backBoundary}`)
}

const fitted = fitTempoSegments(
  [
    { startSec: 0, bpm: 120 },
    { startSec: 15, bpm: 121 },
    { startSec: 30, bpm: 120 },
    { startSec: 45, bpm: 150 },
    { startSec: 60, bpm: 149 },
  ],
  120,
)
if (fitted.length !== 2) {
  fail(`fitTempoSegments expected 2 segments, got ${fitted.length}`)
}
if (fitted[0].bpm < 119 || fitted[0].bpm > 121) {
  fail(`fitTempoSegments first segment bpm unexpected: ${fitted[0].bpm}`)
}
if (fitted[1].atSec !== 45 || fitted[1].bpm < 149 || fitted[1].bpm > 151) {
  fail(`fitTempoSegments second segment unexpected: ${JSON.stringify(fitted[1])}`)
}

const single = fitTempoSegments([], 128)
if (single.length !== 1 || single[0].bpm !== 128) {
  fail('fitTempoSegments empty readings should use fallback bpm')
}

const map120: BeatMapEntry[] = [{ atSec: 0, bpm: 120, beatsPerBar: 4 }]
const nudged = nudgeSecByBeats(1.0, 1, map120, 60)
if (Math.abs(nudged - 1.5) > 0.02) {
  fail(`nudgeSecByBeats +1 expected ~1.5s, got ${nudged}`)
}
const fallback = nudgeSecByBeats(1.0, 1, undefined, 60)
if (Math.abs(fallback - 1.5) > 0.02) {
  fail(`nudgeSecByBeats fallback expected 1.5s, got ${fallback}`)
}

process.stdout.write(JSON.stringify({ ok: true }) + '\n')
