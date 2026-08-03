/**
 * Replacing a program's audio with a genuinely different file must not silently carry forward
 * the OLD file's beat grid / phrase markers, and existing chapters must be clamped to the new
 * (possibly shorter) duration. Before this fix, attachMusicToProgram spread `...program.music`
 * unconditionally, so beatMap/phrases fit to the old track's tempo/length survived onto the new
 * one with no indication anything had changed, and chapters could extend past the new audio's
 * actual length. Found while auditing music/audio sync for the same silent-stale-data class
 * already fixed elsewhere this session.
 *
 * Run: npx vite-node scripts/attach-music-stale-data-test.ts
 */

import assert from 'node:assert/strict'
import { applyAttachedMusic } from '../src/lib/music/attachMusic'
import type { ProgramDocument } from '../src/lib/types'

const baseDoc: ProgramDocument = {
  formatVersion: '1',
  music: {
    audioRef: 'sha256:old-track-digest',
    durationSec: 120,
    sourceLabel: 'old-track.mp3',
    beatMap: [{ startSec: 0, bpm: 120 }],
    phrases: [{ startSec: 0, endSec: 30, label: 'Intro' }],
  },
  events: [],
  chapters: [
    { id: 'ch1', label: 'Opening', startSec: 0, endSec: 60 },
    { id: 'ch2', label: 'Ending', startSec: 60, endSec: 118 },
  ],
} as unknown as ProgramDocument

// 1. Replacing with a genuinely different, SHORTER track: beatMap/phrases must be cleared, and
// chapters extending past the new duration must be clamped.
const replaced = applyAttachedMusic(baseDoc, {
  audioRef: 'sha256:new-track-digest',
  durationSec: 90,
  sourceLabel: 'new-track.mp3',
})
assert.equal(replaced.music.audioRef, 'sha256:new-track-digest')
assert.equal(replaced.music.durationSec, 90)
assert.equal(replaced.music.beatMap, undefined, 'stale beatMap cleared on genuine replacement')
assert.equal(replaced.music.phrases, undefined, 'stale phrases cleared on genuine replacement')
const ch2 = replaced.chapters!.find((c) => c.id === 'ch2')!
assert.ok(ch2.endSec <= 90, `chapter clamped to new duration (got endSec=${ch2.endSec})`)

// 2. Re-attaching the EXACT same file (same digest, e.g. re-uploading after a refresh) must keep
// the beat grid — it's still describing the same audio.
const reattached = applyAttachedMusic(baseDoc, {
  audioRef: 'sha256:old-track-digest',
  durationSec: 120,
  sourceLabel: 'old-track.mp3',
})
assert.deepEqual(reattached.music.beatMap, baseDoc.music.beatMap, 'beatMap kept on same-file reattach')
assert.deepEqual(reattached.music.phrases, baseDoc.music.phrases, 'phrases kept on same-file reattach')

// 3. First-ever attach (no prior audioRef) must not choke on undefined prior beatMap/phrases.
const noMusicDoc: ProgramDocument = { formatVersion: '1', music: { durationSec: 0 }, events: [] }
const firstAttach = applyAttachedMusic(noMusicDoc, {
  audioRef: 'sha256:first-track-digest',
  durationSec: 60,
  sourceLabel: 'first-track.mp3',
})
assert.equal(firstAttach.music.audioRef, 'sha256:first-track-digest')
assert.equal(firstAttach.music.beatMap, undefined)

console.log('[OK]: attach-music-stale-data tests passed')
