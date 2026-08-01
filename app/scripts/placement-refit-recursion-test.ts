/**
 * Regression: refitTailAfterPlacement's dynamic-import callback called itself instead of
 * the imported tryAutoRefitMovementTail — an unconditional infinite microtask loop that
 * froze the tab on every element placement (no error, no crash, just unresponsive).
 *
 * Static check, not a runtime call: microtask-starvation hangs can't be bounded by a
 * same-process timeout (nothing else gets a turn to run, including the timeout itself),
 * so actually invoking the buggy path here would risk hanging CI rather than failing it.
 *
 * Run: npx vite-node scripts/placement-refit-recursion-test.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const FILE = resolve(
  import.meta.dirname,
  '../src/lib/document/domains/placementStore.ts',
)

let failed = 0
function check(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL]: ${msg}`)
    failed++
  }
}

const text = readFileSync(FILE, 'utf-8')
const match = text.match(
  /function refitTailAfterPlacement\(eventId: string\) \{([\s\S]*?)\n\}/,
)
check(match != null, 'refitTailAfterPlacement function found in placementStore.ts')

const body = match?.[1] ?? ''
check(
  /tryAutoRefitMovementTail\(eventId\)/.test(body),
  'callback invokes the imported tryAutoRefitMovementTail(eventId)',
)
check(
  !/refitTailAfterPlacement\(eventId\)/.test(body),
  'callback does not call itself (the actual bug — infinite microtask recursion)',
)

if (failed) {
  console.error(`[ERROR]: placement-refit-recursion-test failed (${failed})`)
  process.exit(1)
}
console.log('[SUCCESS]: placement-refit-recursion-test passed')
