/**
 * Chapter marker ring index resolution.
 * Run: npx vite-node scripts/chapter-marker-colors-test.ts
 */
import {
  CHAPTER_MARKER_COLORS_MIN_COUNT,
  resolveEventChapterIndex,
} from '../src/lib/studio/chapters'
import { ringColorForProgress } from '../src/lib/studio/colors'
import type { ProgramChapter, ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

function elementAt(startSec: number, id = 'e1'): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec, durationSec: 2 },
    element: { code: '2A', label: '2A' },
    entry: { pos: { x: 0, y: 0 } },
    exit: { pos: { x: 1, y: 1 } },
  }
}

const ch1: ProgramChapter = { id: 'ch1', label: 'Opening', startSec: 0, endSec: 30 }
const ch2: ProgramChapter = { id: 'ch2', label: 'Middle', startSec: 30, endSec: 60 }
const ch3: ProgramChapter = { id: 'ch3', label: 'Close', startSec: 60, endSec: 90 }
const chapters = [ch1, ch2, ch3]

assert(CHAPTER_MARKER_COLORS_MIN_COUNT === 2, 'min chapter count is 2')
assert(resolveEventChapterIndex(elementAt(10), [ch1]) === null, 'single chapter → no index')
assert(resolveEventChapterIndex(elementAt(10), chapters) === 0, 'inside first chapter')
assert(resolveEventChapterIndex(elementAt(45), chapters) === 1, 'inside second chapter')

const overlapChapters: ProgramChapter[] = [
  { id: 'a', label: 'A', startSec: 0, endSec: 40 },
  { id: 'b', label: 'B', startSec: 35, endSec: 70 },
]
assert(
  resolveEventChapterIndex(elementAt(37), overlapChapters) === 1,
  'overlap at start prefers later chapter',
)

const gapChapters: ProgramChapter[] = [
  { id: 'g1', label: 'G1', startSec: 0, endSec: 25 },
  { id: 'g2', label: 'G2', startSec: 35, endSec: 60 },
]
assert(
  resolveEventChapterIndex(elementAt(30), gapChapters) === 0,
  'gap between chapters uses preceding',
)

assert(
  resolveEventChapterIndex(elementAt(2), chapters) === 0,
  'before any chapter still maps to first index',
)

const ring0 = ringColorForProgress(0, 3)
const ring2 = ringColorForProgress(2, 3)
assert(ring0 !== ring2, 'progress ladder yields distinct chapter ring colors')

if (failed > 0) process.exit(1)
process.stdout.write(JSON.stringify({ ok: true }) + '\n')
