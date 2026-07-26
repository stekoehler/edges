/**
 * DocumentStorage browser impl — delegates without changing autosave timing constants.
 * Run: npx vite-node scripts/document-storage-delegate-test.ts
 */

import assert from 'node:assert/strict'
import {
  WORKING_DEBOUNCE_MS,
  VERSION_DEBOUNCE_MS,
} from '../src/lib/studio/documentAutosave'
import { documentStorage } from '../src/lib/document/storage/browser'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function main() {
  check('working debounce matches autosave module', documentStorage.workingDebounceMs === WORKING_DEBOUNCE_MS)
  check('version debounce matches autosave module', documentStorage.versionDebounceMs === VERSION_DEBOUNCE_MS)
  check('working debounce is 400ms', documentStorage.workingDebounceMs === 400)
  check('version debounce is 2000ms', documentStorage.versionDebounceMs === 2000)

  check('loadWorkspaceSnapshot delegated', typeof documentStorage.loadWorkspaceSnapshot === 'function')
  check('listRecoveryPrograms delegated', typeof documentStorage.listRecoveryPrograms === 'function')
  check('checkpointVersion delegated', typeof documentStorage.checkpointVersion === 'function')
  check('loadPackageFile delegated', typeof documentStorage.loadPackageFile === 'function')
  check('prepareProgramExport delegated', typeof documentStorage.prepareProgramExport === 'function')
  check('workspaceLoadedPackage delegated', typeof documentStorage.workspaceLoadedPackage === 'function')

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: document-storage-delegate-test passed')
}

main()
