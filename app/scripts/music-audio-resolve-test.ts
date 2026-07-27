/**
 * Audio pack invariants — never embed silent placeholder audio.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { packProgram, unpackPackage } from '../src/lib/package/edges'
import type { ProgramDocument } from '../src/lib/types'

function fail(msg: string): never {
  throw new Error(msg)
}

const audioPath = resolve(import.meta.dirname, '../../data/samples/tiny-music.wav')
const audioBytes = new Uint8Array(readFileSync(audioPath))

const doc: ProgramDocument = {
  formatVersion: '0.4',
  documentId: 'music-audio-resolve-test',
  discipline: 'women',
  rink: { widthM: 30, heightM: 60 },
  music: { durationSec: 10 },
  events: [],
  meta: { title: 'Audio resolve test' },
}

let threw = false
try {
  await packProgram(doc, { embedAudio: true })
} catch (err) {
  threw = err instanceof Error && err.message.includes('without audio bytes')
}
if (!threw) fail('packProgram must reject embedAudio without bytes')

const embedded = await packProgram(doc, {
  embedAudio: true,
  audioBytes,
  audioMime: 'audio/wav',
})
const opened = await unpackPackage(embedded)
if (!opened.audioBlob?.size) fail('embedded unpack should include audio blob')

const reference = await packProgram(doc, {
  embedAudio: false,
  audioBytes,
  audioMime: 'audio/wav',
})
const refOpened = await unpackPackage(reference)
if (refOpened.audioBlob) fail('reference unpack should not bundle audio')

console.log('[SUCCESS]: music-audio-resolve-test passed')
