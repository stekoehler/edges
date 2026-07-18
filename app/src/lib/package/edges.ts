import { unzipSync, zipSync } from 'fflate'

import type { LoadedPackage, PackageManifest, ProgramDocument } from '../types'

const PACKAGE_VERSION = '1.0'
const PROGRAM_FILENAME = 'program.json'
const MANIFEST_FILENAME = 'manifest.json'
const MUSIC_ASSET_PATH = 'assets/audio.wav'
const EXPORTED_BY = 'edges-app/0.1.0'

async function sha256Hex(data: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function makeSilentWav(durationSec = 2, sampleRate = 22050): Uint8Array {
  const nFrames = Math.floor(durationSec * sampleRate)
  const dataSize = nFrames * 2
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i))
  }
  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, dataSize, true)
  return new Uint8Array(buffer)
}

function inferRulesetMeta(program: ProgramDocument) {
  const ruleset = program.ruleset ?? {}
  const catalogues: Record<string, string> = {
    elements: 'catalogue.elements.2025-26.json',
    turns: 'catalogue.turns-steps.2025-26.json',
  }
  if (program.discipline === 'pairs') catalogues.pairs = 'catalogue.pairs.2025-26.json'
  return {
    id: ruleset.id,
    profileId: ruleset.id,
    sovTableId: ruleset.sovTableId,
    catalogues,
  }
}

export async function packProgram(
  program: ProgramDocument,
  audioBytes?: Uint8Array,
  exportedBy = EXPORTED_BY,
): Promise<Uint8Array> {
  const placeholderDur = Math.max(0.5, program.music?.durationSec ?? 2)
  const audio = audioBytes ?? makeSilentWav(placeholderDur)
  const digest = await sha256Hex(audio)
  const programOut: ProgramDocument = structuredClone(program)
  programOut.music = { ...programOut.music, audioRef: `sha256:${digest}` }

  const manifest: PackageManifest = {
    packageVersion: PACKAGE_VERSION,
    format: 'edges',
    createdUtc: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    exportedBy,
    program: {
      filename: PROGRAM_FILENAME,
      formatVersion: programOut.formatVersion,
      title: programOut.meta?.title,
    },
    ruleset: inferRulesetMeta(programOut),
    assets: [
      {
        filename: MUSIC_ASSET_PATH,
        role: 'music',
        sha256: digest,
        mimeType: 'audio/wav',
      },
    ],
  }

  const programJson = new TextEncoder().encode(JSON.stringify(programOut, null, 2))
  const manifestJson = new TextEncoder().encode(JSON.stringify(manifest, null, 2))

  return zipSync({
    [MANIFEST_FILENAME]: manifestJson,
    [PROGRAM_FILENAME]: programJson,
    [MUSIC_ASSET_PATH]: audio,
  })
}

export async function unpackPackage(data: Uint8Array): Promise<LoadedPackage> {
  const files = unzipSync(data)
  const manifestRaw = files[MANIFEST_FILENAME]
  const programRaw = files[PROGRAM_FILENAME]
  if (!manifestRaw) throw new Error(`missing ${MANIFEST_FILENAME}`)
  if (!programRaw) throw new Error(`missing ${PROGRAM_FILENAME}`)

  const manifest = JSON.parse(new TextDecoder().decode(manifestRaw)) as PackageManifest
  const program = JSON.parse(new TextDecoder().decode(programRaw)) as ProgramDocument

  let audioBlob: Blob | null = null
  for (const asset of manifest.assets ?? []) {
    const raw = files[asset.filename]
    if (!raw) throw new Error(`missing asset ${asset.filename}`)
    const actual = await sha256Hex(raw)
    if (actual !== asset.sha256) throw new Error(`hash mismatch for ${asset.filename}`)
    if (asset.role === 'music') {
      audioBlob = new Blob([raw], { type: asset.mimeType ?? 'audio/wav' })
    }
  }

  const audioRef = program.music?.audioRef ?? ''
  if (audioRef.startsWith('sha256:') && audioBlob) {
    const buf = new Uint8Array(await audioBlob.arrayBuffer())
    const actual = await sha256Hex(buf)
    if (actual !== audioRef.slice(7)) throw new Error('program.music.audioRef mismatch')
  }

  return { manifest, program, audioBlob }
}

/** Rehydrate a local autosave snapshot into a LoadedPackage (silent audio if missing). */
export function workspaceLoadedPackage(
  program: ProgramDocument,
  audio?: ArrayBuffer | null,
): LoadedPackage {
  const manifest: PackageManifest = {
    packageVersion: PACKAGE_VERSION,
    format: 'edges',
    createdUtc: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    exportedBy: 'edges-autosave',
    program: {
      filename: PROGRAM_FILENAME,
      formatVersion: program.formatVersion,
      title: program.meta?.title,
    },
    ruleset: inferRulesetMeta(program),
    assets: [],
  }
  const audioBlob = audio
    ? new Blob([audio], { type: 'audio/wav' })
    : new Blob([makeSilentWav(Math.max(0.5, program.music?.durationSec ?? 2))], {
        type: 'audio/wav',
      })
  return { manifest, program, audioBlob }
}

export async function loadPackageFile(file: File): Promise<LoadedPackage> {
  const buf = new Uint8Array(await file.arrayBuffer())
  return unpackPackage(buf)
}

export function exportFilename(title: string | undefined): string {
  const slug =
    title
      ?.trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'program'
  return `${slug}.edges`
}

export function createExportDownloadUrl(blob: Uint8Array): string {
  return URL.createObjectURL(new Blob([blob], { type: 'application/zip' }))
}

export function revokeExportDownloadUrl(url: string | null | undefined): void {
  if (url) URL.revokeObjectURL(url)
}

/** Fast export — program JSON + short silent audio placeholder (timing stays in program.music). */
export async function prepareProgramExport(program: ProgramDocument): Promise<Uint8Array> {
  const placeholderSec = Math.min(Math.max(0.5, program.music?.durationSec ?? 2), 2)
  const blob = await packProgram(program, makeSilentWav(placeholderSec))
  if (!blob.length) throw new Error('Export produced an empty file')
  return blob
}

/**
 * Trigger a file download. Must run synchronously inside a user click handler —
 * browsers block programmatic downloads after `await`.
 */
export function downloadPackage(blob: Uint8Array, filename: string): void {
  const url = URL.createObjectURL(new Blob([blob], { type: 'application/zip' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  // Revoke after the browser has picked up the download — immediate revoke can cancel it.
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}
