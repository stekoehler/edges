/**
 * An event whose clip straddles a chapter boundary must land in exactly one chapter bucket, not
 * both — eventInChapter() is deliberately an overlap test (any part of the clip inside the
 * chapter counts), and chapters don't overlap each other, so a straddling event used to satisfy
 * that test against two adjacent chapters independently and get bucketed into both. This is
 * consumed directly by the coach handoff PDF (one section per chapter) and its overview
 * appendix, so the element printed twice under two different chapter headings on the exported
 * sheet. Found while auditing the export path for the same silent-corruption class already fixed
 * elsewhere this session.
 *
 * Run: npx vite-node scripts/chapterized-sequence-boundary-test.ts
 */

import assert from 'node:assert/strict'
import { getChapterizedSequence } from '../src/lib/document/read'
import type { ProgramChapter, ProgramDocument, ProgramEvent } from '../src/lib/types'

const chapters: ProgramChapter[] = [
  { id: 'ch1', label: 'Opening', startSec: 0, endSec: 30 },
  { id: 'ch2', label: 'Middle', startSec: 30, endSec: 60 },
]

// Starts in ch1, runs 6s past the ch1/ch2 boundary — straddles both.
const straddler: ProgramEvent = {
  id: 'straddle',
  kind: 'element',
  label: 'CCoSp4',
  time: { startSec: 27, durationSec: 9 },
  element: { code: 'CCoSp4', type: 'spin' },
}

// Wholly inside ch1, no straddling.
const insideCh1: ProgramEvent = {
  id: 'inside-ch1',
  kind: 'element',
  label: '3Lz',
  time: { startSec: 5, durationSec: 2 },
  element: { code: '3Lz', type: 'jump' },
}

// Before any chapter starts.
const beforeAny: ProgramEvent = {
  id: 'before-any',
  kind: 'element',
  label: '2A',
  time: { startSec: -2, durationSec: 1 },
  element: { code: '2A', type: 'jump' },
}

const doc: ProgramDocument = {
  formatVersion: '1',
  events: [beforeAny, insideCh1, straddler],
  chapters,
}

const result = getChapterizedSequence(doc)

const ch1Ids = result.chapters.find((b) => b.chapter.id === 'ch1')!.events.map((e) => e.id)
const ch2Ids = result.chapters.find((b) => b.chapter.id === 'ch2')!.events.map((e) => e.id)

const straddlerAppearances = [ch1Ids, ch2Ids].filter((ids) => ids.includes('straddle')).length
assert.equal(straddlerAppearances, 1, 'the straddling event appears in exactly one chapter bucket')

// Boundary rule: an event whose start falls exactly at/after the next chapter's startSec is
// owned by that later chapter (matches resolveEventChapterIndex's tie-break) — here the
// straddler starts at 27s, still inside ch1's [0,30) span, so ch1 owns it.
assert.ok(ch1Ids.includes('straddle'), 'ownership goes to the chapter containing the event start')
assert.ok(!ch2Ids.includes('straddle'), 'not duplicated into the chapter it merely overlaps into')

assert.ok(ch1Ids.includes('inside-ch1'), 'a wholly-contained event is still bucketed correctly')
assert.ok(result.unchaptered.some((e) => e.id === 'before-any'), 'an event before any chapter is unchaptered')

console.log('[OK]: chapterized-sequence-boundary tests passed')
