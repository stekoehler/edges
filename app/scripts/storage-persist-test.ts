/**
 * Storage boot — persist + estimate.
 * Run: npx vite-node scripts/storage-persist-test.ts
 */

import { lowStorageWarning, tryPersistStorage } from '../src/lib/document/storage/storageBoot'

function check(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

let persistCalled = false
const nav = {
  storage: {
    persist: async () => {
      persistCalled = true
      return true
    },
    estimate: async () => ({ usage: 0, quota: 1024 * 1024 * 1024 }),
  },
} as Navigator

check(await tryPersistStorage(nav), 'persist returns true when available')
check(persistCalled, 'persist called')

check(!(await tryPersistStorage({} as Navigator)), 'absent storage API returns false')
check(lowStorageWarning(0, 1024) !== null, 'low quota warns')
check(lowStorageWarning(0, 1024 * 1024 * 1024) === null, 'ample quota silent')

console.log('[SUCCESS]: storage-persist-test passed')
