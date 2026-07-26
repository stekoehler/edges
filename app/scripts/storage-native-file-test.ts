/**
 * FSAA capability module — feature-detect and error resolution (Stage 2).
 * Run: npx vite-node scripts/storage-native-file-test.ts
 */

import { FileStorageError, fsaaAvailable, queryFilePermission, requestFilePermission, resolveFileError } from '../src/lib/document/storage/nativeFile'
import { documentStorage } from '../src/lib/document/storage/browser'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function main() {
  check('fsaaAvailable is boolean', typeof fsaaAvailable() === 'boolean')

  const notFound = resolveFileError(Object.assign(new Error('gone'), { name: 'NotFoundError' }))
  check('NotFoundError → file_missing', notFound.code === 'file_missing')

  const denied = resolveFileError(Object.assign(new Error('nope'), { name: 'NotAllowedError' }))
  check('NotAllowedError → permission_denied', denied.code === 'permission_denied')

  const typed = resolveFileError(new FileStorageError('write_failed', 'boom'))
  check('FileStorageError passthrough', typed.message === 'boom')

  check('documentStorage.fsaaAvailable', typeof documentStorage.fsaaAvailable() === 'boolean')
  check('documentStorage.getFileBinding', typeof documentStorage.getFileBinding === 'function')
  check('documentStorage.pickOpenFileHandle', typeof documentStorage.pickOpenFileHandle === 'function')
  check('documentStorage.pickSaveFileHandle', typeof documentStorage.pickSaveFileHandle === 'function')
  check('documentStorage.bindFile', typeof documentStorage.bindFile === 'function')
  check('documentStorage.clearFileBinding', typeof documentStorage.clearFileBinding === 'function')

  check('queryFilePermission exported', typeof queryFilePermission === 'function')
  check('requestFilePermission exported', typeof requestFilePermission === 'function')

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: storage-native-file-test passed')
}

main()
