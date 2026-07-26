/**
 * Error boundary helpers — global fatal error store.
 * Run: npx vite-node scripts/error-boundary-test.ts
 */

import {
  appFatalError,
  clearAppFatalError,
  reportAppFatalError,
} from '../src/lib/studio/appErrorState'
import { get } from 'svelte/store'

function check(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

clearAppFatalError()
check(get(appFatalError) === null, 'starts clear')

reportAppFatalError('test failure')
check(get(appFatalError) === 'test failure', 'reports message')

clearAppFatalError()
check(get(appFatalError) === null, 'clears after reset')

console.log('[SUCCESS]: error-boundary-test passed')
