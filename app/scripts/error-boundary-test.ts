/**
 * Error boundary helpers — global fatal error store.
 * Run: npx vite-node scripts/error-boundary-test.ts
 */

import {
  appFatalError,
  clearAppFatalError,
  isBenignGlobalError,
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

check(isBenignGlobalError('ResizeObserver loop completed with undelivered notifications.'), 'RO loop benign')
check(isBenignGlobalError('ResizeObserver loop limit exceeded'), 'RO limit benign')
check(!isBenignGlobalError('Cannot read properties of null'), 'real errors not benign')

reportAppFatalError('ResizeObserver loop completed with undelivered notifications.')
check(get(appFatalError) === null, 'reportAppFatalError ignores benign RO noise')

console.log('[SUCCESS]: error-boundary-test passed')
