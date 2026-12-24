/**
 * 1. Changing the music must not throw away the undo history, and undo must not bring back a
 *    different song's data.
 * 2. "Save to file…" on a program with no linked file has to create and link one.
 * Run: npx vite-node scripts/music-undo-and-link-test.ts
 */
import './testSupport/localStoragePolyfill.mjs'
import './testSupport/idbPolyfill.mjs'
import { get } from 'svelte/store'

import { loaded, program, setPackage, updateProgram } from '../src/lib/document/core'
import { attachMusic, clearMusic } from '../src/lib/document/domains/musicStore'
import * as consent from '../src/lib/document/fileAccessConsent'
import { documentStorage } from '../src/lib/document/storage/browser'
import { _setTestFileBindings } from '../src/lib/document/storage/fileBindings'
import { _setTestLastKnownGoodStore } from '../src/lib/document/storage/lastKnownGood'
import {
  _setTestFsaaAvailable,
  createInMemoryFileHandle,
  readMockHandleBytes,
} from '../src/lib/document/storage/nativeFile'
import { silentWavBlob } from '../src/lib/music/silentWav'
import { unpackPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { undo } from '../src/lib/store'

let failed = 0
function check(label: string, cond: boolean) {
  if (cond) return
  console.error(`[FAIL]: ${label}`)
  failed++
}

globalThis.requestAnimationFrame ??= ((cb: FrameRequestCallback) => setTimeout(() => cb(0), 0)) as never
globalThis.URL.createObjectURL ??= () => 'blob:test'
_setTestFsaaAvailable(true)
_setTestFileBindings(new Map())
_setTestLastKnownGoodStore(new Map())

// No audio decoder outside a browser: stand in for the element that reports a file's length.
class FakeAudio {
  duration = 90
  onloadedmetadata: (() => void) | null = null
  addEventListener(type: string, fn: () => void) {
    if (type === 'loadedmetadata') setTimeout(fn, 0)
  }
  removeEventListener() {}
  set src(_v: string) {
    setTimeout(() => this.onloadedmetadata?.(), 0)
  }
}
;(globalThis as { Audio?: unknown }).Audio = FakeAudio
;(globalThis as { document?: unknown }).document ??= { createElement: () => new FakeAudio() }

const song = (name: string, seconds: number) =>
  new File([silentWavBlob(seconds)], name, { type: 'audio/wav' })
const title = () => get(program)?.meta?.title
const rename = (t: string) =>
  updateProgram((d) => ({ ...d, meta: { ...d.meta, title: t } }), { recordHistory: true })

async function main() {
  const base = createBlankProgram({ title: 'One' })
  setPackage(await documentStorage.workspaceLoadedPackage(base), { checkpointLabel: false })

  rename('Two')
  await attachMusic(song('first.wav', 90))
  const firstRef = get(program)?.music.audioRef
  check('music attached', Boolean(firstRef) && title() === 'Two')
  undo()
  check('an edit made before attaching music can still be undone', title() === 'One')
  check('undo keeps the attached song', get(program)?.music.audioRef === firstRef)

  rename('Three')
  await clearMusic()
  check('music removed', !get(program)?.music.audioRef)
  undo()
  check('an edit made before removing music can still be undone', title() === 'One')
  check('undo does not bring back a removed song’s reference', !get(program)?.music.audioRef)

  // An edit made while a long song is still being read must not be rolled back.
  const pending = attachMusic(song('second.wav', 60))
  rename('Edited while loading')
  await pending
  check('edits made while the song loads are kept', title() === 'Edited while loading')

  // --- Save to file… ---
  const handle = createInMemoryFileHandle('linked.edges')
  ;(globalThis as { window?: unknown }).window ??= globalThis
  Object.assign(globalThis, {
    showSaveFilePicker: async () => handle,
    showOpenFilePicker: async () => [],
    FileSystemFileHandle: class {},
  })
  const saveToNewFile = (consent as { saveOpenProgramToNewFile?: () => Promise<{ displayName: string; songLeftOut: boolean } | null> })
    .saveOpenProgramToNewFile
  check('Save to file has something to call', typeof saveToNewFile === 'function')
  const saved = await saveToNewFile?.()
  check('it reports the file name', saved?.displayName === 'linked.edges')
  const id = get(program)!.documentId!
  check('the program is linked to the file', Boolean(await documentStorage.getFileBinding(id)))
  if (saved) {
    const written = await unpackPackage(new Uint8Array(await readMockHandleBytes(handle)))
    check('the file holds the program', written.program.meta?.title === 'Edited while loading')
    check('with the song the coach attached', written.musicInFile === true && !saved.songLeftOut)
  }

  // A program that only names a song it was sent without stays without it, and says so.
  setPackage({ ...get(loaded)!, musicInFile: false }, { checkpointLabel: false })
  const second = await saveToNewFile?.()
  check('a song the sender left out stays out, and the coach is told', second?.songLeftOut === true)

  if (failed) {
    console.error(`[ERROR]: ${failed} check(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: music-undo-and-link-test passed')
}

void main()
