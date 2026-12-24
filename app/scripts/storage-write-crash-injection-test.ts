/**
 * Atomic write failure injection — proves commit-on-close and LKG ordering.
 * Run: npx vite-node scripts/storage-write-crash-injection-test.ts
 */

import { get } from 'svelte/store'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { packProgram } from '../src/lib/package/edges'
import { _setTestFileBindings } from '../src/lib/document/storage/fileBindings'
import { createFileBinding } from '../src/lib/document/storage/fileBindings'
import { durabilityStatus } from '../src/lib/document/storage/durability'
import {
  _setTestLastKnownGoodStore,
} from '../src/lib/document/storage/lastKnownGood'
import {
  _setTestWriteFailure,
  createInMemoryFileHandle,
  readMockHandleBytes,
  writePackageAtomically,
  type WriteFailurePoint,
} from '../src/lib/document/storage/nativeFile'
import { writeProgramToBoundFile } from '../src/lib/document/storage/writeThrough'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i])
}

async function runFailureCase(
  label: string,
  point: WriteFailurePoint,
  oldBytes: Uint8Array,
  newBytes: Uint8Array,
): Promise<void> {
  const handle = createInMemoryFileHandle('crash-test.edges', oldBytes)
  _setTestWriteFailure(point)
  try {
    await writePackageAtomically(handle, newBytes)
    check(`${label}: write should throw`, false)
  } catch {
    /* expected */
  }
  _setTestWriteFailure(null)
  const onDisk = readMockHandleBytes(handle)
  check(`${label}: on-disk equals old bytes`, bytesEqual(onDisk, oldBytes))
  check(`${label}: on-disk not new bytes`, !bytesEqual(onDisk, newBytes))
}

async function main() {
  const oldBytes = new Uint8Array([1, 2, 3, 4, 5])
  const newBytes = new Uint8Array([9, 8, 7, 6])

  await runFailureCase('A mid_write', 'mid_write', oldBytes, newBytes)
  await runFailureCase('B before_close', 'before_close', oldBytes, newBytes)
  await runFailureCase('C after_createWritable', 'after_createWritable', oldBytes, newBytes)

  const successHandle = createInMemoryFileHandle('success.edges', oldBytes)
  _setTestWriteFailure(null)
  await writePackageAtomically(successHandle, newBytes)
  check('D success: on-disk equals new bytes', bytesEqual(readMockHandleBytes(successHandle), newBytes))

  const lkgStore = new Map<string, Uint8Array>()
  const bindings = new Map<string, ReturnType<typeof createFileBinding>>()
  const program = createBlankProgram({ title: 'LKG test' })
  const documentId = program.documentId!
  const handle = createInMemoryFileHandle('lkg-test.edges', oldBytes)
  bindings.set(documentId, createFileBinding(documentId, handle, 'lkg-test.edges'))
  _setTestFileBindings(bindings)
  _setTestLastKnownGoodStore(lkgStore)

  const packed = await packProgram(program, { embedAudio: false })
  _setTestWriteFailure('before_close')
  // A restored old file is not a save: the write must still fail, or the coach is told
  // "Saved" while their latest edit is missing from disk.
  const reportedSaved = await writeProgramToBoundFile(program, packed).then(
    () => true,
    () => false,
  )
  _setTestWriteFailure(null)

  check('E: LKG store has old bytes', Boolean(lkgStore.get(documentId) && bytesEqual(lkgStore.get(documentId)!, oldBytes)))
  check('F: restore writes old bytes back', bytesEqual(readMockHandleBytes(handle), oldBytes))
  check('F: failed write is not reported as saved', !reportedSaved)
  check('F: durability shows file_error after restore', get(durabilityStatus) === 'file_error')
  check('F: binding keeps no false save time', bindings.get(documentId)?.lastFileSaveAt == null)

  const noPrior = createBlankProgram({ title: 'No prior file' })
  const noId = noPrior.documentId!
  const emptyHandle = createInMemoryFileHandle('empty.edges', new Uint8Array())
  bindings.set(noId, createFileBinding(noId, emptyHandle, 'empty.edges'))
  _setTestWriteFailure('mid_write')
  let threw = false
  try {
    await writeProgramToBoundFile(noPrior, await packProgram(noPrior, { embedAudio: false }))
  } catch {
    threw = true
  }
  _setTestWriteFailure(null)
  check('G: no prior LKG throws cleanly', threw)
  check('G: durability file_error when no LKG', get(durabilityStatus) === 'file_error')

  _setTestFileBindings(null)
  _setTestLastKnownGoodStore(null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: storage-write-crash-injection-test passed')
}

void main()
