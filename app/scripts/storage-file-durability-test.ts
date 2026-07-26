/**
 * File storage error → durability state mapping (keystone closure).
 * Run: npx vite-node scripts/storage-file-durability-test.ts
 */

import { get } from 'svelte/store'
import { FileStorageError } from '../src/lib/document/storage/nativeFile'
import {
  durabilityStatus,
  syncDurabilityFromStorageError,
} from '../src/lib/document/storage/durability'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function main() {
  syncDurabilityFromStorageError(new FileStorageError('file_missing', 'gone'))
  check('file_missing → file_missing state', get(durabilityStatus) === 'file_missing')

  syncDurabilityFromStorageError(new FileStorageError('permission_denied', 'nope'))
  check('permission_denied → file_permission_needed', get(durabilityStatus) === 'file_permission_needed')

  syncDurabilityFromStorageError(new FileStorageError('write_failed', 'boom'))
  check('write_failed → file_error', get(durabilityStatus) === 'file_error')

  syncDurabilityFromStorageError(new Error('unknown'))
  check('unknown → file_error', get(durabilityStatus) === 'file_error')

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: storage-file-durability-test passed')
}

main()
