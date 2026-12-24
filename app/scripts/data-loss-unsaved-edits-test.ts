/**
 * Opening from the library must never silently discard edits that only exist in this browser.
 * The library used to load the older file, and autosave then overwrote the newer recovery copy.
 * Run: npx vite-node scripts/data-loss-unsaved-edits-test.ts
 */
import './testSupport/localStoragePolyfill.mjs'
import './testSupport/idbPolyfill.mjs'
import { get, writable } from 'svelte/store'

import { program } from '../src/lib/document/core'
import { openLibraryProgramRow } from '../src/lib/document/lifecycle'
import {
  _setTestFileBindings,
  createFileBinding,
  saveFileBinding,
} from '../src/lib/document/storage/fileBindings'
import { _setTestFsaaAvailable, createInMemoryFileHandle } from '../src/lib/document/storage/nativeFile'
import { createOrchestratedAutosave } from '../src/lib/document/storage/orchestratedAutosave'
import {
  flushPendingWorkspaceAutosave,
  listProgramVersions,
  loadWorkspaceSnapshot,
  markWorkspaceFileSynced,
  scheduleWorkingAutosave,
} from '../src/lib/document/storage/recoveryCache'
import { packProgram, unpackPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0
function check(label: string, cond: boolean) {
  if (cond) return
  console.error(`[FAIL]: ${label}`)
  failed++
}

_setTestFsaaAvailable(true)
_setTestFileBindings(new Map())
const HOUR = 3_600_000

/** A program on disk plus (optionally) different content in the browser recovery copy. */
async function scenario(opts: { fileAgeMs: number; browserTitle?: string; flush?: boolean }) {
  const bytes = await packProgram(createBlankProgram({ title: 'In file' }), { embedAudio: false })
  const doc = (await unpackPackage(bytes)).program
  const h = createInMemoryFileHandle('p.edges', bytes)
  h.getFile = async () =>
    new File([bytes as BlobPart], 'p.edges', { lastModified: Date.now() - opts.fileAgeMs })
  const id = doc.documentId!
  await saveFileBinding(createFileBinding(id, h, 'p.edges'))
  scheduleWorkingAutosave(
    opts.browserTitle ? { ...doc, meta: { ...doc.meta, title: opts.browserTitle } } : doc,
  )
  if (opts.flush !== false) await flushPendingWorkspaceAutosave()
  const open = () =>
    openLibraryProgramRow({ documentId: id, displayName: 'p.edges', lastOpenedAt: 0, source: 'opened' })
  const versions = async () => (await listProgramVersions(id)).map((v) => v.title)
  return { id, open, versions }
}

{
  const s = await scenario({ fileAgeMs: HOUR, browserTitle: 'Newer edits' })
  const r = await s.open()
  check('newer browser edits are opened', get(program)?.meta?.title === 'Newer edits')
  check('coach is told', Boolean(r?.pkg.warnings?.some((w) => /unsaved edits/i.test(w))))
  check('the file version is kept in version history', (await s.versions()).includes('In file'))
}
{
  const s = await scenario({ fileAgeMs: HOUR, browserTitle: 'Typed just now', flush: false })
  await s.open()
  check('edits still waiting to autosave are included', get(program)?.meta?.title === 'Typed just now')
}
{
  const s = await scenario({ fileAgeMs: -HOUR, browserTitle: 'Older edits' })
  const r = await s.open()
  check('a newer file wins', get(program)?.meta?.title === 'In file')
  check('older browser edits are kept in version history', (await s.versions()).includes('Older edits'))
  check('coach is told about them', Boolean(r?.pkg.warnings?.some((w) => /unsaved edits/i.test(w))))
}
{
  const s = await scenario({ fileAgeMs: HOUR })
  const r = await s.open()
  check('identical copies open without a notice', !r?.pkg.warnings?.length)
}
{
  const s = await scenario({ fileAgeMs: HOUR, browserTitle: 'Already saved' })
  await markWorkspaceFileSynced(s.id, Date.now())
  await s.open()
  check('a synced recovery copy does not override the file', get(program)?.meta?.title === 'In file')
}

// Delayed file writes: what is true when the timer fires can change while the write runs.
{
  const s = await scenario({ fileAgeMs: HOUR })
  const doc = { ...createBlankProgram({ title: 'Edit 1' }), documentId: s.id }
  let music = new Blob(['track A'])
  const h = createInMemoryFileHandle('q.edges')
  // Another program is opened just after the timer fires, before the write itself starts.
  h.queryPermission = async () => {
    music = new Blob(['track B'])
    return 'granted'
  }
  await saveFileBinding(
    createFileBinding(s.id, h, 'q.edges', { embedAudio: true, embedAthlete: false }),
  )
  const current = writable<ProgramDocument | null>(doc)
  const written: string[] = []
  const stop = createOrchestratedAutosave(
    current,
    () => music,
    () => undefined,
    () => 'audio/wav',
    async (blob) => new Uint8Array(await blob.arrayBuffer()),
    async (_doc, options) => {
      written.push(new TextDecoder().decode(options?.audioBytes))
      // A second edit lands, and reaches the recovery copy, while the first is being written.
      if (written.length === 1) {
        current.set({ ...doc, meta: { ...doc.meta, title: 'Edit 2' } })
        await flushPendingWorkspaceAutosave()
      }
      return { savedAt: Date.now() }
    },
  )
  while (!written.length) await new Promise((r) => setTimeout(r, 5))
  await new Promise((r) => setTimeout(r, 100))
  stop()
  check('a delayed save writes its own music', written[0] === 'track A')
  const copy = await loadWorkspaceSnapshot(s.id)
  check('recovery copy holds the second edit', copy?.program.meta?.title === 'Edit 2')
  check('an edit made during a save stays marked unsaved', copy?.dirty === true)
}

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: data-loss-unsaved-edits-test passed')
process.exit(0)
