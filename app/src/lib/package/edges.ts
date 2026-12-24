import { unzipSync, zipSync } from 'fflate'

import { cacheAudioBlob, loadCachedAudio, loadWorkspaceSnapshot } from '../document/storage/recoveryCache'
import { programAudioBlob } from '../music/programAudio'
import { silentWavBlob } from '../music/silentWav'
import { sha256HexBytes } from '../crypto/sha256'
import { musicAssetPath } from '../music/audioMeta'
import type { AthleteProfile } from '../types-athlete'
import type { LoadedPackage, PackageManifest, ProgramDocument } from '../types'
import { applyAthleteMetaToProgram, ATHLETE_FILENAME } from './athletePack'
import { capturePcsSnapshot } from '../studio/ageGroupResolver'
import { resolveAthleteProfileForProgram } from '../studio/athleteProfileForProgram'
import { buildManifestFromProgram, PROGRAM_FILENAME } from './buildManifest'
import { compareFormatVersions, EXPORTED_BY_APP, PACKAGE_VERSION } from './formatVersion'
import { normalizeLoadedProgram } from './normalizeProgram'
import { mergeLoadWarnings, validateProgramDocument } from './validateProgram'

const MANIFEST_FILENAME = 'manifest.json'
const REQUIRED_PROGRAM_KEYS = ['formatVersion', 'discipline', 'rink', 'music', 'events'] as const

/**
 * Structural checks aligned with scripts/package_lib.py validate_package().
 *
 * packageVersion is a version *gate*, not a structural check (E6: older files must always keep
 * opening) — an older or equal packageVersion is fine and silent; only a packageVersion newer
 * than this app understands degrades (warns, doesn't throw), matching how programFormatVersion
 * already handles "newer than this app" in normalizeProgram.ts. It used to throw on ANY
 * mismatch, which meant bumping PACKAGE_VERSION for an additive manifest field would have made
 * every previously-saved .edges file unopenable.
 */
export function validateLoadedPackage(
  manifest: PackageManifest,
  program: ProgramDocument,
): string[] {
  const errors: string[] = []
  const warnings: string[] = []
  if (compareFormatVersions(manifest.packageVersion ?? '0', PACKAGE_VERSION) > 0) {
    warnings.push(
      `This file was saved with a newer EDGES package format (${manifest.packageVersion}). Some details may not appear.`,
    )
  }
  if (manifest.format !== 'edges') {
    errors.push(`unsupported format: ${manifest.format ?? 'missing'}`)
  }
  for (const key of REQUIRED_PROGRAM_KEYS) {
    if (!(key in program)) errors.push(`program missing required key: ${key}`)
  }
  if (!Array.isArray(program.events)) {
    errors.push('program.events must be an array')
  }
  if (errors.length) throw new Error(errors.join('; '))
  return warnings
}

export interface PackOptions {
  audioBytes?: Uint8Array
  audioMime?: string
  /** When false, program + manifest only (audio resolved from workspace cache on unpack). */
  embedAudio?: boolean
  exportedBy?: string
  /** Preserve from loaded manifest when re-exporting. */
  createdBy?: string
  /** When false, omit athlete.json (Share default). Direct pack defaults true when profile provided. */
  embedAthlete?: boolean
  athleteProfile?: AthleteProfile | null
  /** Explicit share-export choice to omit the athlete link (`meta.athleteId`) entirely, not just
   *  skip embedding the profile — set only by a deliberate "don't include athlete" share. Must
   *  never be inferred from `athleteProfile` being absent: an ordinary local autosave/write-
   *  through also has no profile to pass whenever this browser hasn't cached the linked athlete,
   *  and that must never delete the program's link to its own athlete. */
  dropAthleteLink?: boolean
}

function resolvePackOptions(
  audioOrOptions?: Uint8Array | PackOptions,
  exportedByLegacy?: string,
): PackOptions {
  if (audioOrOptions instanceof Uint8Array) {
    return { audioBytes: audioOrOptions, exportedBy: exportedByLegacy }
  }
  return audioOrOptions ?? {}
}

function findMusicAsset(manifest: PackageManifest, files: Record<string, Uint8Array>) {
  for (const asset of manifest.assets ?? []) {
    if (asset.role === 'music' && files[asset.filename]) {
      return { asset, raw: files[asset.filename] }
    }
  }
  for (const [filename, raw] of Object.entries(files)) {
    if (filename.startsWith('assets/audio')) {
      return {
        asset: {
          filename,
          role: 'music',
          sha256: '',
          mimeType: 'audio/wav',
        },
        raw,
      }
    }
  }
  return null
}

function parseAthleteFile(raw: Uint8Array): AthleteProfile {
  try {
    return JSON.parse(new TextDecoder().decode(raw)) as AthleteProfile
  } catch {
    throw new Error(`invalid JSON in ${ATHLETE_FILENAME}`)
  }
}

function findAthleteFile(
  manifest: PackageManifest,
  files: Record<string, Uint8Array>,
): AthleteProfile | undefined {
  const filename = manifest.athlete?.filename ?? ATHLETE_FILENAME
  const raw = files[filename]
  if (!raw) return undefined
  return parseAthleteFile(raw)
}

export async function packProgram(
  program: ProgramDocument,
  audioOrOptions?: Uint8Array | PackOptions,
  exportedByLegacy?: string,
): Promise<Uint8Array> {
  const options = resolvePackOptions(audioOrOptions, exportedByLegacy)
  const embedAudio = options.embedAudio ?? Boolean(options.audioBytes?.length)
  const embedAthlete = options.embedAthlete ?? Boolean(options.athleteProfile)
  const exportedBy = options.exportedBy ?? EXPORTED_BY_APP
  let programOut: ProgramDocument = structuredClone(program)

  const files: Record<string, Uint8Array> = {}
  const assets: PackageManifest['assets'] = []
  let athleteManifest: PackageManifest['athlete']

  if (embedAthlete && options.athleteProfile) {
    const profile = options.athleteProfile
    programOut = applyAthleteMetaToProgram(programOut, profile)
    const athleteJson = new TextEncoder().encode(JSON.stringify(profile, null, 2))
    files[ATHLETE_FILENAME] = athleteJson
    athleteManifest = {
      filename: ATHLETE_FILENAME,
      athleteId: profile.athleteId,
      label: profile.label,
    }
  } else if (options.dropAthleteLink && programOut.meta?.athleteId) {
    // Deliberate share-export choice to omit the athlete entirely — a bare athleteId pointing
    // at nothing on the receiving coach's machine is meaningless, so drop the reference too.
    programOut = { ...programOut, meta: { ...programOut.meta, athleteId: undefined } }
  }

  // PCS forecast transport: snapshot from whichever athlete this coach was actually working
  // with, even when identity itself isn't embedded (share-strip) — a receiving coach without
  // that athlete still sees the PCS that was showing at export, not a silent reset to zero.
  const pcsSource = options.athleteProfile ?? resolveAthleteProfileForProgram(programOut)
  if (pcsSource) {
    programOut = {
      ...programOut,
      meta: { ...programOut.meta, pcs: capturePcsSnapshot(pcsSource, programOut) },
    }
  }

  if (embedAudio) {
    if (!options.audioBytes?.length) {
      throw new Error('Cannot embed music without audio bytes')
    }
    const audio = options.audioBytes
    const mime = options.audioMime ?? 'audio/wav'
    const digest = await sha256HexBytes(audio)
    const assetPath = musicAssetPath(mime)
    programOut.music = { ...programOut.music, audioRef: `sha256:${digest}` }
    assets.push({
      filename: assetPath,
      role: 'music',
      sha256: digest,
      mimeType: mime,
    })
    files[assetPath] = audio
  } else if (options.audioBytes) {
    const digest = await sha256HexBytes(options.audioBytes)
    programOut.music = { ...programOut.music, audioRef: `sha256:${digest}` }
  }

  const manifest = buildManifestFromProgram(programOut, {
    exportedBy,
    assets,
    createdBy: options.createdBy,
    athlete: athleteManifest,
    athleteProfile: options.athleteProfile ?? null,
  })

  const programJson = new TextEncoder().encode(JSON.stringify(programOut, null, 2))
  const manifestJson = new TextEncoder().encode(JSON.stringify(manifest, null, 2))

  return zipSync({
    [MANIFEST_FILENAME]: manifestJson,
    [PROGRAM_FILENAME]: programJson,
    ...files,
  })
}

export async function unpackPackage(data: Uint8Array): Promise<LoadedPackage> {
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(data)
  } catch {
    throw new Error('Not a valid .edges zip archive')
  }
  const manifestRaw = files[MANIFEST_FILENAME]
  const programRaw = files[PROGRAM_FILENAME]
  if (!manifestRaw) throw new Error(`missing ${MANIFEST_FILENAME}`)
  if (!programRaw) throw new Error(`missing ${PROGRAM_FILENAME}`)

  let manifest: PackageManifest
  let program: ProgramDocument
  try {
    manifest = JSON.parse(new TextDecoder().decode(manifestRaw)) as PackageManifest
  } catch {
    throw new Error(`invalid JSON in ${MANIFEST_FILENAME}`)
  }
  try {
    program = JSON.parse(new TextDecoder().decode(programRaw)) as ProgramDocument
  } catch {
    throw new Error(`invalid JSON in ${PROGRAM_FILENAME}`)
  }
  const packageWarnings = validateLoadedPackage(manifest, program)

  const normalized = normalizeLoadedProgram(program)
  const schemaWarnings = validateProgramDocument(normalized.program)

  let audioBlob: Blob | null = null
  const music = findMusicAsset(manifest, files)
  if (music) {
    const { asset, raw } = music
    const actual = await sha256HexBytes(raw)
    if (asset.sha256 && actual !== asset.sha256) {
      throw new Error(`hash mismatch for ${asset.filename}`)
    }
    audioBlob = new Blob([raw], { type: asset.mimeType ?? 'audio/wav' })
  }

  const audioRef = normalized.program.music?.audioRef ?? ''
  if (audioRef.startsWith('sha256:') && audioBlob) {
    const buf = new Uint8Array(await audioBlob.arrayBuffer())
    const actual = await sha256HexBytes(buf)
    if (actual !== audioRef.slice(7)) throw new Error('program.music.audioRef mismatch')
  }

  const athleteProfile = findAthleteFile(manifest, files)

  const preSchemaWarnings = [...packageWarnings, ...normalized.warnings]
  return {
    manifest,
    program: normalized.program,
    audioBlob,
    musicInFile: Boolean(audioBlob),
    athleteProfile,
    warnings: mergeLoadWarnings(
      preSchemaWarnings.length ? preSchemaWarnings : undefined,
      schemaWarnings,
    ),
  }
}

async function audioMatchesRef(bytes: Uint8Array, audioRef: string): Promise<boolean> {
  return audioRef === `sha256:${await sha256HexBytes(bytes)}`
}

/** Resolve audio from bundled asset, IndexedDB cache, or recovery workspace snapshot. */
export async function resolveLoadedPackageAudio(pkg: LoadedPackage): Promise<LoadedPackage> {
  if (programAudioBlob(pkg)) return { ...pkg, musicMissing: false }
  const audioRef = pkg.program.music?.audioRef
  if (!audioRef) return { ...pkg, musicMissing: false }

  const cached = await loadCachedAudio(audioRef)
  if (cached) {
    if (await audioMatchesRef(new Uint8Array(await cached.arrayBuffer()), audioRef)) {
      return { ...pkg, audioBlob: cached, musicMissing: false }
    }
    // A bad cache entry means the music is missing here, never that the program can't open (E7).
    console.warn('[edges] cached audio does not match this program — treating it as missing')
  }

  const documentId = pkg.program.documentId
  if (documentId) {
    const ws = await loadWorkspaceSnapshot(documentId)
    if (ws?.audio?.byteLength) {
      const mime = ws.audioMime ?? 'audio/wav'
      const blob = new Blob([ws.audio], { type: mime })
      if (await audioMatchesRef(new Uint8Array(ws.audio), audioRef)) {
        await cacheAudioBlob(audioRef, blob, mime, ws.sourceLabel)
        return { ...pkg, audioBlob: blob, musicMissing: false }
      }
    }
  }

  return {
    ...pkg,
    audioBlob: silentWavBlob(pkg.program.music?.durationSec ?? 150),
    musicMissing: true,
  }
}

/** Rehydrate a local autosave snapshot into a LoadedPackage. */
export async function workspaceLoadedPackage(
  program: ProgramDocument,
  audio?: ArrayBuffer | null,
): Promise<LoadedPackage> {
  const normalized = normalizeLoadedProgram(program)
  const programOut = normalized.program

  const manifest = buildManifestFromProgram(programOut, {
    exportedBy: 'edges-autosave',
    assets: [],
  })

  const schemaWarnings = validateProgramDocument(programOut)
  const warnings = mergeLoadWarnings(
    normalized.warnings.length ? normalized.warnings : undefined,
    schemaWarnings,
  )

  const savedRef = programOut.music?.audioRef
  // Recovery copies written before placeholder audio was filtered out can hold silence.
  if (audio && (!savedRef || (await audioMatchesRef(new Uint8Array(audio), savedRef)))) {
    return {
      manifest,
      program: programOut,
      audioBlob: new Blob([audio], { type: 'audio/wav' }),
      warnings,
    }
  }

  const audioRef = programOut.music?.audioRef
  if (!audioRef) {
    return {
      manifest,
      program: programOut,
      audioBlob: silentWavBlob(programOut.music?.durationSec ?? 150),
      musicMissing: false,
      warnings,
    }
  }

  return resolveLoadedPackageAudio({
    manifest,
    program: programOut,
    audioBlob: null,
    warnings,
  })
}

export async function loadPackageFile(file: File): Promise<LoadedPackage> {
  let buf: Uint8Array
  try {
    buf = new Uint8Array(await file.arrayBuffer())
  } catch {
    throw new Error(`Could not read ${file.name}`)
  }
  if (!buf.length) throw new Error(`${file.name} is empty`)
  return resolveLoadedPackageAudio(await unpackPackage(buf))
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

export interface ProgramExportOptions {
  embedAudio?: boolean
  audioBytes?: Uint8Array
  audioMime?: string
  /** Preserve from loaded manifest when re-exporting. */
  createdBy?: string
  embedAthlete?: boolean
  athleteProfile?: AthleteProfile | null
  dropAthleteLink?: boolean
}

/** Export program — reference by default; embed when sharing with music. */
export async function prepareProgramExport(
  program: ProgramDocument,
  options?: ProgramExportOptions,
): Promise<Uint8Array> {
  const blob = await packProgram(program, {
    embedAudio: options?.embedAudio ?? false,
    embedAthlete: options?.embedAthlete ?? false,
    audioBytes: options?.audioBytes,
    audioMime: options?.audioMime,
    createdBy: options?.createdBy,
    athleteProfile: options?.athleteProfile,
    dropAthleteLink: options?.dropAthleteLink,
  })
  if (!blob.length) throw new Error('Export produced an empty file')
  return blob
}

export function mimeFromLoadedAudio(blob: Blob | null | undefined): string {
  if (blob?.type && blob.type !== 'application/octet-stream') return blob.type
  return 'audio/wav'
}

export function audioBytesFromBlob(blob: Blob): Promise<Uint8Array> {
  return blob.arrayBuffer().then((buf) => new Uint8Array(buf))
}

/**
 * Trigger a file download. Must run synchronously inside a user click handler —
 * browsers block programmatic downloads after `await`.
 */
/** Load the bundled demo/sample program (edges zip or legacy JSON). */
export async function loadSampleProgramPackage(): Promise<LoadedPackage> {
  try {
    const edges = await fetch('/demo/example.junior-ladies-fs.edges')
    if (edges.ok) {
      const buf = new Uint8Array(await edges.arrayBuffer())
      return resolveLoadedPackageAudio(await unpackPackage(buf))
    }
  } catch {
    /* optional */
  }
  const json = await fetch('/demo/example.junior-ladies-fs.json')
  if (!json.ok) throw new Error('Sample program not found')
  const program = JSON.parse(await json.text()) as ProgramDocument
  return workspaceLoadedPackage(program)
}

export function downloadPackage(blob: Uint8Array, filename: string): void {
  const url = URL.createObjectURL(new Blob([blob], { type: 'application/zip' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}
