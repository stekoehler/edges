/**
 * Rinkside RS-2/3 — layout prefs + sequence projection helpers.
 * Run: npx vite-node scripts/rinkside-layout-prefs-test.ts
 */

import { getAnnotationsForEvent, getChapterizedSequence } from '../src/lib/document/read'
import {
  DEFAULT_RINKSIDE_LAYOUT,
  loadRinksideLayoutPrefs,
  saveRinksideLayoutPrefs,
} from '../src/rinkside/layout/rinksideLayoutPrefs'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const storage = new Map<string, string>()
const ls = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => {
    storage.set(k, v)
  },
  removeItem: (k: string) => {
    storage.delete(k)
  },
}
Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true })

check('default layout', DEFAULT_RINKSIDE_LAYOUT.slots.join(',') === 'sequence')

saveRinksideLayoutPrefs({ slots: ['sequence', 'map', 'notes'] })
const loaded = loadRinksideLayoutPrefs()
check('persist three slots', loaded.slots.join(',') === 'sequence,map,notes')
check('persist three weights', loaded.slotWeights.length === 3)

saveRinksideLayoutPrefs({ slots: ['map', 'map', 'sequence', 'notes', 'notes'] })
check('dedupe + cap', loadRinksideLayoutPrefs().slots.join(',') === 'map,sequence,notes')

saveRinksideLayoutPrefs({ slots: [] as unknown as typeof DEFAULT_RINKSIDE_LAYOUT.slots })
check('empty falls back', loadRinksideLayoutPrefs().slots.join(',') === 'sequence')

import { applyPaneResize } from '../src/rinkside/layout/paneSlotResize'

const resized = applyPaneResize([1.65, 1], 0, 80, 400)
check('resize increases first pane', resized[0] > 1.65 && resized[1] < 1)
check('resize preserves count', resized.length === 2)

const fixture: ProgramDocument = {
  formatVersion: '0.4',
  discipline: 'singles',
  rink: { standard: 'isu', units: 'm', origin: 'center' },
  music: { durationSec: 120 },
  meta: { title: 'RS-2 fixture' },
  chapters: [{ id: 'ch1', label: 'Opening', startSec: 0, endSec: 60 }],
  events: [
    {
      id: 'e1',
      kind: 'element',
      label: '3Lz',
      time: { startSec: 10, durationSec: 4 },
      element: { type: 'jump_solo', code: '3Lz' },
    },
  ],
  annotations: [
    {
      id: 'a1',
      body: 'Push entry',
      anchor: { kind: 'event', eventId: 'e1' },
    },
  ],
}

const chapterized = getChapterizedSequence(fixture)
check('chapterized event', chapterized.chapters[0]?.events[0]?.id === 'e1')
check('event annotations', getAnnotationsForEvent(fixture, 'e1').length === 1)
check('missing annotations', getAnnotationsForEvent(fixture, 'missing').length === 0)

if (failed) {
  console.error(`[ERROR]: ${failed} rinkside layout/sequence test(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: rinkside layout/sequence tests passed')
