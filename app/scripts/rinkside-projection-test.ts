/**
 * Rinkside RS-1 — read projection helpers + import boundary.
 * Run: npx vite-node scripts/rinkside-projection-test.ts
 */

import {
  buildPlaybackNowLabel,
  buildSequenceOrderIndex,
  findEventAtPlayhead,
  findGlideContextAtPlayhead,
  getChapterizedSequence,
  getMapPaths,
  getProgramNotes,
  getSortedEvents,
  sequenceRowTier,
} from '../src/lib/document/read'
import { snapshotRinksideProjection } from '../src/rinkside/projection'
import type { ProgramDocument } from '../src/lib/types'
import { execSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const fixture: ProgramDocument = {
  formatVersion: '0.4',
  discipline: 'singles',
  rink: { standard: 'isu', units: 'm', origin: 'center' },
  music: { durationSec: 180 },
  meta: { title: 'RS-1 fixture', notes: 'Boards handoff note' },
  chapters: [
    { id: 'ch1', label: 'Opening', startSec: 0, endSec: 60 },
    { id: 'ch2', label: 'Middle', startSec: 60, endSec: 120 },
  ],
  events: [
    {
      id: 'e1',
      kind: 'element',
      label: '3Lz',
      time: { startSec: 10, durationSec: 4 },
      element: { type: 'jump_solo', code: '3Lz' },
      path: [{ x: 0, y: 0 }, { x: 5, y: 2 }],
    },
    {
      id: 'e2',
      kind: 'element',
      label: 'StSq',
      time: { startSec: 70, durationSec: 8 },
      element: { type: 'step', code: 'StSq' },
    },
  ],
}

check('notes projection', getProgramNotes(fixture) === 'Boards handoff note')
check('sorted events', getSortedEvents(fixture).map((e) => e.id).join(',') === 'e1,e2')

const orderIndex = buildSequenceOrderIndex(fixture)
check('sequence index e1', orderIndex.get('e1') === 1)
check('sequence index e2', orderIndex.get('e2') === 2)

const chapterized = getChapterizedSequence(fixture)
check('chapter count', chapterized.chapters.length === 2)
check('ch1 event', chapterized.chapters[0]?.events[0]?.id === 'e1')
check('ch2 event', chapterized.chapters[1]?.events[0]?.id === 'e2')
check('unchaptered empty', chapterized.unchaptered.length === 0)

check('playhead in e1', findEventAtPlayhead(fixture, 12)?.id === 'e1')
check('playhead in e2', findEventAtPlayhead(fixture, 72)?.id === 'e2')
check('playhead gap', findEventAtPlayhead(fixture, 50) === null)

const glideEarly = findGlideContextAtPlayhead(fixture, 20)
check('glide between e1 and e2', glideEarly?.previousEvent.id === 'e1' && glideEarly?.nextEvent.id === 'e2')
check('glide early keeps previous', glideEarly?.pastMidpoint === false)
check(
  'glide early label',
  buildPlaybackNowLabel(null, glideEarly) === 'now: 3Lz → StSq',
)

const glideLate = findGlideContextAtPlayhead(fixture, 50)
check('glide late past midpoint', glideLate?.pastMidpoint === true)
check('glide late label', buildPlaybackNowLabel(null, glideLate) === 'now: → StSq')

check('hold label', buildPlaybackNowLabel(findEventAtPlayhead(fixture, 12), null) === 'now: 3Lz')

check('map paths', getMapPaths(fixture).length === 1 && getMapPaths(fixture)[0]?.id === 'e1')

const snap = snapshotRinksideProjection(fixture, 12)
check('snapshot boards notes empty', snap.boardsLiveNotes.length === 0)
check('snapshot includes handoff notes', snap.notes === 'Boards handoff note')
check('snapshot sequence index', snap.sequenceOrderIndex.get('e1') === 1)
check('snapshot session scope chapter', snap.sessionScope.kind === 'chapter')
check('sequence row tier scored', sequenceRowTier(fixture.events[0]!) === 'scored')

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
try {
  execSync('uv run python scripts/scan_rinkside_imports.py', {
    cwd: root,
    stdio: 'pipe',
    encoding: 'utf-8',
  })
  check('rinkside import boundary', true)
} catch {
  check('rinkside import boundary', false)
}

if (failed) {
  console.error(`[ERROR]: ${failed} rinkside projection test(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: rinkside projection tests passed')
