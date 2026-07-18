/**
 * CI music pack runner — reference vs embedded export invariants.
 * Usage (from app/): npx vite-node scripts/music-pack-test.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { beatAtSec, secAtBeat } from '../src/lib/music/beatMap'
import { packProgram, unpackPackage } from '../src/lib/package/edges'
import type { ProgramDocument } from '../src/lib/types'

const fixturePath = resolve(import.meta.dirname, '../../data/fixtures/scratch.coach-built.json')
const audioPath = resolve(import.meta.dirname, '../../data/samples/tiny-music.wav')

function fail(error: string) {
  process.stdout.write(JSON.stringify({ ok: false, error }) + '\n')
  process.exit(1)
}

const doc = JSON.parse(readFileSync(fixturePath, 'utf-8')) as ProgramDocument
const audioBytes = new Uint8Array(readFileSync(audioPath))
const beatMap = [{ atSec: 0, bpm: 120, beatsPerBar: 4 }]
doc.music = { ...doc.music, durationSec: 10, beatMap }

try {
  const embedded = await packProgram(doc, {
    audioBytes,
    audioMime: 'audio/wav',
    embedAudio: true,
  })
  const reference = await packProgram(doc, {
    audioBytes,
    audioMime: 'audio/wav',
    embedAudio: false,
  })

  if (reference.length >= 50_000) fail(`reference too large: ${reference.length}`)
  if (embedded.length <= reference.length) fail('embedded should be larger than reference')

  const emb = await unpackPackage(embedded)
  const ref = await unpackPackage(reference)

  if (emb.program.music.audioRef !== ref.program.music.audioRef) {
    fail('audioRef mismatch')
  }
  if (JSON.stringify(emb.program.music.beatMap) !== JSON.stringify(ref.program.music.beatMap)) {
    fail('beatMap changed between export modes')
  }
  if (!emb.audioBlob) fail('embedded missing audio')
  if (ref.audioBlob) fail('reference should not include audio blob')

  const beat = beatAtSec(2.5, beatMap)
  const sec = secAtBeat(beat, beatMap)
  if (Math.abs(sec - 2.5) > 0.02) fail(`beat round-trip drift ${sec}`)

  process.stdout.write(JSON.stringify({ ok: true, refKb: (reference.length / 1024).toFixed(1) }) + '\n')
} catch (err) {
  fail(err instanceof Error ? err.message : String(err))
}
