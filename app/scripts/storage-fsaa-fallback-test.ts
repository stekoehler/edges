/**
 * No-FSAA browser fallback — recovery-only durability, no false "saved".
 * Run: npx vite-node scripts/storage-fsaa-fallback-test.ts
 */

import { get } from 'svelte/store'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createBlankProgram } from '../src/lib/package/programFactory'
import {
  _setTestFileBindings,
  createFileBinding,
} from '../src/lib/document/storage/fileBindings'
import {
  autosaveStatus,
  durabilityStatus,
  syncLegacyAutosaveStores,
} from '../src/lib/document/storage/durability'
import { durabilityHint } from '../src/lib/document/storage/durabilityCopy'
import { _setTestFsaaAvailable, createInMemoryFileHandle } from '../src/lib/document/storage/nativeFile'
import { flushFileWriteForTest } from '../src/lib/document/storage/orchestratedAutosave'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  _setTestFsaaAvailable(false)

  const program = createBlankProgram({ title: 'Safari fallback' })
  const documentId = program.documentId!
  const handle = createInMemoryFileHandle('safari.edges', new Uint8Array())
  const bindings = new Map()
  bindings.set(documentId, createFileBinding(documentId, handle, 'safari.edges'))
  _setTestFileBindings(bindings)

  syncLegacyAutosaveStores('idle', null)
  await flushFileWriteForTest(
    program,
    () => null,
    () => undefined,
    async () => new Uint8Array(),
    async () => ({ savedAt: Date.now() }),
  )
  check('no FSAA + binding → file_unsaved', get(durabilityStatus) === 'file_unsaved')
  check('no FSAA never file_saved', get(durabilityStatus) !== 'file_saved')
  check('autosave shim not saved', get(autosaveStatus) !== 'saved')

  syncLegacyAutosaveStores('file_saved', Date.now())
  const savedHint = durabilityHint('file_saved', Date.now(), (ms) => String(ms))
  check('file_saved hint mentions file', Boolean(savedHint?.includes('your file')))

  syncLegacyAutosaveStores('cache_saved', Date.now())
  const cacheHint = durabilityHint('cache_saved', Date.now(), (ms) => String(ms))
  check('cache_saved hint recovery-only', cacheHint === 'Recovery copy in browser only')

  syncLegacyAutosaveStores('cache_saved', Date.now())
  check('cache_saved does not map to autosave saved', get(autosaveStatus) !== 'saved')

  const shareSrc = readFileSync(resolve('src/lib/studio/shareExport.ts'), 'utf8')
  check('Share path does not write through', !shareSrc.includes('writeThrough'))

  _setTestFsaaAvailable(null)
  _setTestFileBindings(null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: storage-fsaa-fallback-test passed')
}

void main()
