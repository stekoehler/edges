/** Chapter create defaults + label resolution. */

import {
  CHAPTER_MIN_DURATION_SEC,
  clampChapter,
  defaultChapterEnd,
  resolveChapterLabel,
} from '../src/lib/studio/chapters'
import { formatTimecodeSec, parseTimecodeSec } from '../src/lib/studio/transportTime'
import type { ProgramChapter } from '../src/lib/types'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(CHAPTER_MIN_DURATION_SEC === 3, 'min chapter span 3 s')

const endDefault = defaultChapterEnd([], 10, 160)
assert(endDefault === 50, 'default end = start + 40 s span')

const endCapped = defaultChapterEnd([], 150, 160)
assert(endCapped === 160, 'default end capped at program duration')

const beforeNext = defaultChapterEnd(
  [{ id: 'ch1', label: 'A', startSec: 35, endSec: 60 }],
  10,
  160,
)
assert(beforeNext === 35, 'default end stops at next chapter start')

assert(resolveChapterLabel([]) === 'Chapter 1', 'default label')
assert(resolveChapterLabel([], '  ') === 'Chapter 1', 'blank label → default')
assert(resolveChapterLabel([], 'Opening') === 'Opening', 'custom label kept')

const clamped = clampChapter(
  { id: 'ch2', label: 'B', startSec: 158, endSec: 200 },
  160,
)
assert(clamped.startSec === 157, 'clamp pulls start back for min duration')
assert(clamped.endSec === 160, 'clamp end at program duration')

assert(formatTimecodeSec(83.2) === '1:23.20', 'timecode display two decimals')
assert(parseTimecodeSec('1:23.20') === 83.2, 'parse M:SS.cc')
assert(parseTimecodeSec('83.2') === 83.2, 'parse plain seconds')

console.log('[SUCCESS]: chapter-create-test passed')
