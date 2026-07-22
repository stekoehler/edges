/**
 * UI reset registry — register, run, unsubscribe.
 * Run: npx vite-node scripts/reset-registry-test.ts
 */

import {
  clearUiResetsForTests,
  registerUiReset,
  runUiResets,
} from '../src/lib/document/resetRegistry'

let failed = 0
let calls = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function main() {
  clearUiResetsForTests()
  calls = 0

  const unsub = registerUiReset(() => {
    calls++
  })
  runUiResets()
  check('registered reset runs', calls === 1)

  unsub()
  runUiResets()
  check('unsubscribed reset does not run', calls === 1)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: reset-registry-test passed')
}

main()
