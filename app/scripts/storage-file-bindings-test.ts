/**
 * File binding persistence — session fallback + IDB-safe records.
 * Run: npx vite-node scripts/storage-file-bindings-test.ts
 */

import {
  _resetFileBindingsDbForTests,
  _setTestFileBindings,
  createFileBinding,
  loadFileBinding,
  persistFileBindingRecord,
  saveFileBinding,
} from '../src/lib/document/storage/fileBindings'
import { createInMemoryFileHandle } from '../src/lib/document/storage/nativeFile'
import { DEFAULT_PACK_POLICY } from '../src/lib/document/storage/packPolicy'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const handle = createInMemoryFileHandle('vault-test.edges')
const dirty = createFileBinding('doc-1', handle, 'vault-test.edges', DEFAULT_PACK_POLICY)
// @ts-expect-error — accidental vault row fields must not reach IDB
;(dirty as Record<string, unknown>).fileHandle = handle
;(dirty as Record<string, unknown>).library = { tss: 50 }

const clean = persistFileBindingRecord(dirty)
check('strips accidental fileHandle field', !('fileHandle' in clean))
check('strips accidental library field', !('library' in clean))
check('keeps handle on binding record', clean.handle === handle)

_setTestFileBindings(new Map())
await saveFileBinding(clean)
const loaded = await loadFileBinding('doc-1')
check('round-trips through test store', loaded?.displayName === 'vault-test.edges')

_resetFileBindingsDbForTests()

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: storage-file-bindings-test passed')
