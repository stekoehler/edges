/**
 * FSAA nudge trigger logic.
 * Run: npx vite-node scripts/fsaa-nudge-test.ts
 */

import {
  dismissFsaaNudge,
  FSAA_NUDGE_DISMISS_KEY,
  readFsaaNudgeDismissed,
  shouldShowFsaaNudge,
} from '../src/lib/document/storage/fsaaNudge'

if (typeof localStorage === 'undefined') {
  const store = new Map<string, string>()
  ;(globalThis as { localStorage?: Storage }).localStorage = {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.get(key) ?? null
    },
    setItem(key: string, value: string) {
      store.set(key, value)
    },
    removeItem(key: string) {
      store.delete(key)
    },
    key() {
      return null
    },
  }
}

function check(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const base = {
  fsaaAvailable: true,
  hasFileBinding: false,
  studioActive: true,
  durabilityState: 'cache_saved' as const,
  dismissed: false,
}

check(shouldShowFsaaNudge(base), 'shows when cache-only on chromium')
check(!shouldShowFsaaNudge({ ...base, fsaaAvailable: false }), 'hidden without fsaa')
check(!shouldShowFsaaNudge({ ...base, hasFileBinding: true }), 'hidden when bound')
check(!shouldShowFsaaNudge({ ...base, studioActive: false }), 'hidden in library')
check(!shouldShowFsaaNudge({ ...base, durabilityState: 'file_saved' }), 'hidden when file saved')
check(shouldShowFsaaNudge({ ...base, durabilityState: 'file_unsaved' }), 'shows when file_unsaved')

localStorage.removeItem(FSAA_NUDGE_DISMISS_KEY)
dismissFsaaNudge()
check(readFsaaNudgeDismissed(), 'dismiss persists')
check(!shouldShowFsaaNudge({ ...base, dismissed: true }), 'hidden after dismiss')

localStorage.removeItem(FSAA_NUDGE_DISMISS_KEY)

console.log('[SUCCESS]: fsaa-nudge-test passed')
