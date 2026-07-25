/**
 * CI playback helpers — duration authority + seek sync contracts.
 * Usage (from app/): npx vite-node scripts/music-playback-test.ts
 */
import { beatAtSec, secAtBeat, snapSecToBeat } from '../src/lib/music/beatMap'

function fail(error: string) {
  process.stdout.write(JSON.stringify({ ok: false, error }) + '\n')
  process.exit(1)
}

const beatMap = [{ atSec: 0, bpm: 120, beatsPerBar: 4 }]

// Duration authority contract
function syncDuration(docDur: number, audioDur: number): number | null {
  if (!Number.isFinite(audioDur) || audioDur <= 0) return null
  if (Math.abs(audioDur - docDur) <= 0.1) return docDur
  return Math.round(audioDur * 1000) / 1000
}

const synced = syncDuration(2, 157.6)
if (synced !== 157.6) fail(`expected duration sync to audio metadata, got ${synced}`)

// Seek contract — always clamp to audio when finite
function seekTime(requested: number, audioDur: number): number {
  if (!Number.isFinite(audioDur) || audioDur <= 0) return requested
  return Math.min(requested, Math.max(0, audioDur - 0.001))
}

if (seekTime(50, 157.6) !== 50) fail('seek while paused should accept requested time')
if (seekTime(200, 157.6) > 157.6) fail('seek should clamp to audio duration')

const beat = beatAtSec(30, beatMap)
const back = secAtBeat(beat, beatMap)
if (Math.abs(back - 30) > 0.02) fail('beat map round-trip failed')

const snapped = snapSecToBeat(1.03, beatMap)
if (Math.abs(snapped - 1.0) > 0.02) fail(`snap expected ~1.0 got ${snapped}`)

const offsetMap = [{ atSec: 0, bpm: 120, beatsPerBar: 4, beatOffsetSec: 0.25 }]
const offsetBeat = beatAtSec(1.25, offsetMap)
if (Math.abs(offsetBeat - 2) > 0.02) fail(`offset beat map failed at 1.25s: ${offsetBeat}`)

process.stdout.write(JSON.stringify({ ok: true }) + '\n')
