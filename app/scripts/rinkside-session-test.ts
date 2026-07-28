/**
 * Rinkside session prefs — localStorage round-trip.
 * Run: npx vite-node scripts/rinkside-session-test.ts
 */

import {
  loadRinksideSessionPrefs,
  noteRinksideProgramOpened,
  RINKSIDE_SESSION_KEY,
  saveRinksideSessionPrefs,
} from '../src/rinkside/rinksideSession'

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

ls.removeItem(RINKSIDE_SESSION_KEY)

check('missing prefs', loadRinksideSessionPrefs() === null)

saveRinksideSessionPrefs({
  documentId: 'doc-1',
  playheadSec: 12.5,
  savedAt: 1,
})
const loaded = loadRinksideSessionPrefs()
check('round-trip id', loaded?.documentId === 'doc-1')
check('round-trip playhead', loaded?.playheadSec === 12.5)

noteRinksideProgramOpened('doc-2')
const noted = loadRinksideSessionPrefs()
check('note open resets playhead', noted?.documentId === 'doc-2' && noted.playheadSec === 0)

ls.removeItem(RINKSIDE_SESSION_KEY)

if (failed) {
  console.error(`[ERROR]: ${failed} rinkside session test(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: rinkside session tests passed')
