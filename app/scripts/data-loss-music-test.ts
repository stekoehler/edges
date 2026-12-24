/**
 * Music must survive open/save/reopen, and placeholder silence must never pass for real music.
 *
 * 1. A program shared without music got its placeholder silence cached under the real track's
 *    audioRef, so the next open threw "cached audio does not match" and "Continue" played silence
 *    with no notice.
 * 2. "Allow saving" / relocate rewrote a file that carried music without its music.
 * 3. Opening a music-less file, or removing music from a file that embeds it, wrote silence in.
 *
 * Run: npx vite-node scripts/data-loss-music-test.ts
 */
import './testSupport/localStoragePolyfill.mjs'
import './testSupport/idbPolyfill.mjs'
import { get } from 'svelte/store'

import { loaded, program, setPackage } from '../src/lib/document/core'
import { clearMusic, getLoadedAudioBytes } from '../src/lib/document/domains/musicStore'
import { grantFileWriteConsent } from '../src/lib/document/fileAccessConsent'
import {
  createNewProgramWithOptionalBinding,
  openEdgesFile,
  restoreFromRecovery,
} from '../src/lib/document/lifecycle'
import { applyAttachedMusic } from '../src/lib/music/attachMusic'
import { sha256HexBytes } from '../src/lib/music/audioMeta'
import { documentStorage } from '../src/lib/document/storage/browser'
import { _setTestFileBindings } from '../src/lib/document/storage/fileBindings'
import { _setTestLastKnownGoodStore } from '../src/lib/document/storage/lastKnownGood'
import { packPolicyFromFile } from '../src/lib/document/storage/packPolicy'
import {
  _setTestFsaaAvailable,
  createInMemoryFileHandle,
  readMockHandleBytes,
} from '../src/lib/document/storage/nativeFile'
import {
  cacheAudioBlob,
  flushPendingWorkspaceAutosave,
  initDocumentAutosave,
} from '../src/lib/document/storage/recoveryCache'
import { programAudioBlob } from '../src/lib/music/programAudio'
import { silentWavBlob } from '../src/lib/music/silentWav'
import {
  loadPackageFile,
  packProgram,
  unpackPackage,
} from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0
function check(label: string, cond: boolean) {
  if (cond) return
  console.error(`[FAIL]: ${label}`)
  failed++
}

globalThis.requestAnimationFrame ??= ((cb: FrameRequestCallback) => setTimeout(() => cb(0), 0)) as never
_setTestFsaaAvailable(true)
_setTestFileBindings(new Map())
_setTestLastKnownGoodStore(new Map())

const EMBED = { embedAudio: true, embedAthlete: false }
const track = (fill: number) => new Uint8Array(5000).fill(fill)
const asFile = (bytes: Uint8Array) => new File([bytes as BlobPart], 'shared.edges')
const onDisk = (h: FileSystemFileHandle) => unpackPackage(readMockHandleBytes(h))
const reference = (title: string, fill: number) =>
  packProgram(createBlankProgram({ title }), { embedAudio: false, audioBytes: track(fill) })
const withMusic = (title: string, fill: number) =>
  packProgram(createBlankProgram({ title }), { embedAudio: true, audioBytes: track(fill) })

const stopAutosave = initDocumentAutosave(
  program,
  () => programAudioBlob(get(loaded)),
  () => undefined,
  () => 'audio/wav',
)

// 1 — shared without music: reopen and Continue both still work, and both say music is missing
{
  const bytes = await reference('No music', 3)
  const first = await loadPackageFile(asFile(bytes))
  check('first open reports missing music', first.musicMissing === true)
  setPackage(first, { checkpointLabel: false })
  await flushPendingWorkspaceAutosave()
  check('placeholder is not offered as music', (await getLoadedAudioBytes()) === undefined)

  const second = await loadPackageFile(asFile(bytes)).catch(() => null)
  check('second open works', second != null)
  check('second open still reports missing music', second?.musicMissing === true)
  const recovered = await restoreFromRecovery(first.program.documentId!)
  check('Continue reports missing music', recovered?.musicMissing === true)
}

// 1b — a device whose cache an earlier version already spoiled recovers by itself
{
  const bytes = await reference('Spoiled cache', 4)
  const ref = (await unpackPackage(bytes)).program.music.audioRef!
  await cacheAudioBlob(ref, silentWavBlob(1), 'audio/wav')
  const pkg = await loadPackageFile(asFile(bytes)).catch(() => null)
  check('spoiled cache does not block opening', pkg?.musicMissing === true)

  const spoiled = await documentStorage.workspaceLoadedPackage(
    (await unpackPackage(bytes)).program,
    await silentWavBlob(1).arrayBuffer(),
  )
  check('spoiled recovery copy reports missing music', spoiled.musicMissing === true)
}

// 2 — granting save permission keeps the music
{
  const h = createInMemoryFileHandle('music.edges', await withMusic('With music', 7))
  const pkg = await onDisk(h)
  setPackage(pkg, { checkpointLabel: false })
  const documentId = pkg.program.documentId!
  const ok = await grantFileWriteConsent({
    documentId,
    handle: h,
    fileName: h.name,
    packPolicy: EMBED,
    mode: 'open',
  })
  check('consent granted', ok)
  check('music survives "Allow saving"', (await onDisk(h)).audioBlob?.size === 5000)

  // 2b — any other save that has no audio in hand keeps what the file already holds
  await documentStorage.writeProgramToBoundFile(get(program) as ProgramDocument, {})
  check('music survives a save without audio in hand', (await onDisk(h)).audioBlob?.size === 5000)

  // 3a — removing music really removes it, rather than embedding silence
  await clearMusic()
  await documentStorage.writeProgramToBoundFile(get(program)!, {
    audioBytes: await getLoadedAudioBytes(),
  })
  const cleared = await onDisk(h)
  check('removed music is gone from the file', cleared.audioBlob === null)
  check('removed music leaves no audioRef', !cleared.program.music.audioRef)
}

// 3b — opening a music-less file does not turn its missing track into silence
{
  const h = createInMemoryFileHandle('reference.edges', await reference('Reference', 9))
  const before = (await onDisk(h)).program.music.audioRef
  const { pkg } = await openEdgesFile(await h.getFile(), { handle: h })
  const binding = await documentStorage.getFileBinding(pkg.program.documentId!)
  check('music-less file is not bound as embedding music', binding?.packPolicy.embedAudio === false)
  await documentStorage.writeProgramToBoundFile(get(program)!, {
    audioBytes: await getLoadedAudioBytes(),
  })
  const after = await onDisk(h)
  check('no silence written into the file', after.audioBlob === null)
  check('link to the real track is kept', Boolean(before) && after.program.music.audioRef === before)
}

// 4 — a file that arrives without its song stays without it, even when this browser has the song
{
  const bytes = await reference('Sent without song', 21)
  const ref = (await unpackPackage(bytes)).program.music.audioRef!
  await cacheAudioBlob(ref, new Blob([track(21)], { type: 'audio/wav' }), 'audio/wav')
  const h = createInMemoryFileHandle('without.edges', bytes)
  const save = async () =>
    documentStorage.writeProgramToBoundFile(get(program)!, {
      audioBytes: await getLoadedAudioBytes(),
    })

  const { pkg } = await openEdgesFile(await h.getFile(), { handle: h })
  check('song still plays from this browser', (await getLoadedAudioBytes())?.length === 5000)
  check('received file is judged by its contents', packPolicyFromFile(pkg).embedAudio === false)
  await save()
  const after = await onDisk(h)
  check('song is not added to the file', after.audioBlob === null)
  check('file still names its song', after.program.music.audioRef === ref)

  // Re-granting permission goes by the file too, not by what an earlier version remembered.
  await documentStorage.bindFile(pkg.program.documentId!, h, EMBED)
  h.queryPermission = async () => 'prompt'
  const again = await openEdgesFile(await h.getFile(), { handle: h })
  check('permission is asked again', again.consent?.mode === 'reauthorize')
  check('re-granting does not add the song', again.consent?.packPolicy.embedAudio === false)
}

// 4b — a file that arrives with its song keeps it
{
  const h = createInMemoryFileHandle('with.edges', await withMusic('Sent with song', 22))
  const { pkg } = await openEdgesFile(await h.getFile(), { handle: h })
  check('file with a song is judged by its contents', packPolicyFromFile(pkg).embedAudio === true)
  await documentStorage.writeProgramToBoundFile(get(program)!, {
    audioBytes: await getLoadedAudioBytes(),
  })
  check('file with a song keeps it', (await onDisk(h)).audioBlob?.size === 5000)
}

// 5 — a coach's own new program carries its song, also when the song is attached after a reopen
{
  const pickSave = documentStorage.pickSaveFileHandle
  const h = createInMemoryFileHandle('mine.edges')
  documentStorage.pickSaveFileHandle = async () => h
  const attach = async (fill: number) => {
    const attachment = {
      audioRef: `sha256:${await sha256HexBytes(track(fill))}`,
      durationSec: 60,
      sourceLabel: 'song.wav',
    }
    setPackage({
      ...get(loaded)!,
      program: applyAttachedMusic(get(program)!, attachment),
      audioBlob: new Blob([track(fill)], { type: 'audio/wav' }),
      musicMissing: false,
    })
    await documentStorage.writeProgramToBoundFile(get(program)!, {
      audioBytes: await getLoadedAudioBytes(),
    })
  }

  check('new program created', await createNewProgramWithOptionalBinding())
  await attach(31)
  check('new program is saved with its song', (await onDisk(h)).audioBlob?.size === 5000)

  check('second new program created', await createNewProgramWithOptionalBinding())
  check('no song yet, none in the file', (await onDisk(h)).audioBlob === null)
  await openEdgesFile(await h.getFile(), { handle: h })
  await attach(32)
  check('song attached after reopening is saved too', (await onDisk(h)).audioBlob?.size === 5000)
  documentStorage.pickSaveFileHandle = pickSave
}

stopAutosave()
if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: data-loss-music-test passed')
process.exit(0)
