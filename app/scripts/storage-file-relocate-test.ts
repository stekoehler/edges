/**
 * File missing / permission / relocate paths (keystone verification).
 * Run: npx vite-node scripts/storage-file-relocate-test.ts
 */

import { get } from 'svelte/store'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { relocatePrompt, relocateBoundFile } from '../src/lib/document/fileAccessConsent'
import { documentStorage } from '../src/lib/document/storage/browser'
import {
  _setTestFileBindings,
  createFileBinding,
} from '../src/lib/document/storage/fileBindings'
import {
  durabilityStatus,
  syncDurabilityFromStorageError,
} from '../src/lib/document/storage/durability'
import {
  createInMemoryFileHandle,
  readHandleBytes,
  _setTestFsaaAvailable,
} from '../src/lib/document/storage/nativeFile'
import { flushFileWriteForTest } from '../src/lib/document/storage/orchestratedAutosave'

if (typeof globalThis.requestAnimationFrame === 'undefined') {
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
    cb(0)
    return 0
  }
}

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  const notFoundErr = Object.assign(new Error('gone'), { name: 'NotFoundError' })
  const missingHandle = {
    name: 'missing.edges',
    kind: 'file' as const,
    queryPermission: async () => 'granted' as PermissionState,
    getFile: async () => {
      throw notFoundErr
    },
  } as FileSystemFileHandle

  let readThrew = false
  try {
    await readHandleBytes(missingHandle)
  } catch (err) {
    readThrew = true
    syncDurabilityFromStorageError(err)
  }
  check('NotFoundError on read throws', readThrew)
  check('NotFoundError → file_missing', get(durabilityStatus) === 'file_missing')

  _setTestFsaaAvailable(true)
  const program = createBlankProgram({ title: 'perm test' })
  const documentId = program.documentId!
  const permHandle = createInMemoryFileHandle('perm.edges', new Uint8Array())
  let requestCalled = false
  permHandle.queryPermission = async () => 'prompt' as PermissionState
  permHandle.requestPermission = async () => {
    requestCalled = true
    return 'granted' as PermissionState
  }
  const bindings = new Map<string, ReturnType<typeof createFileBinding>>()
  bindings.set(documentId, createFileBinding(documentId, permHandle, 'perm.edges'))
  _setTestFileBindings(bindings)

  await flushFileWriteForTest(
    program,
    () => null,
    () => undefined,
    async () => new Uint8Array(),
    async () => ({ savedAt: Date.now() }),
  )
  check('permission prompt → file_permission_needed', get(durabilityStatus) === 'file_permission_needed')
  check('autosave does not call requestPermission', !requestCalled)

  _setTestFileBindings(null)

  const prompt = relocatePrompt(documentId, 'moved.edges')
  check('relocatePrompt mode', prompt.mode === 'relocate')
  check('relocatePrompt documentId', prompt.documentId === documentId)

  const relocateBindings = new Map<string, ReturnType<typeof createFileBinding>>()
  _setTestFileBindings(relocateBindings)
  const newHandle = createInMemoryFileHandle('relocated.edges', new Uint8Array([2, 3]))
  const origPick = documentStorage.pickOpenFileHandle
  const origBind = documentStorage.bindFile
  const origWrite = documentStorage.writeProgramToBoundFile
  let boundHandle: FileSystemFileHandle | null = null

  documentStorage.pickOpenFileHandle = async () => newHandle
  documentStorage.bindFile = async (id, h, policy) => {
    boundHandle = h
    relocateBindings.set(id, createFileBinding(id, h, h.name, policy))
  }
  documentStorage.writeProgramToBoundFile = async () => ({ savedAt: Date.now() })

  const relocated = await relocateBoundFile(documentId, prompt.packPolicy)
  check('relocateBoundFile succeeds', relocated)
  check('relocateBoundFile updates binding handle', boundHandle === newHandle)

  documentStorage.pickOpenFileHandle = origPick
  documentStorage.bindFile = origBind
  documentStorage.writeProgramToBoundFile = origWrite
  _setTestFsaaAvailable(null)
  _setTestFileBindings(null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: storage-file-relocate-test passed')
}

void main()
