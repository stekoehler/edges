/**
 * Manifest-only read path for vault listing — no program.json parse.
 */

import { unzipSync } from 'fflate'
import type { PackageManifest } from '../types'
import { PACKAGE_VERSION } from './formatVersion'

const MANIFEST_FILENAME = 'manifest.json'

export interface ManifestReadResult {
  manifest: PackageManifest
  needsFullParse: boolean
}

export function readManifestFromPackage(data: Uint8Array): ManifestReadResult {
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(data)
  } catch {
    throw new Error('Not a valid .edges zip archive')
  }
  const manifestRaw = files[MANIFEST_FILENAME]
  if (!manifestRaw) throw new Error(`missing ${MANIFEST_FILENAME}`)

  let manifest: PackageManifest
  try {
    manifest = JSON.parse(new TextDecoder().decode(manifestRaw)) as PackageManifest
  } catch {
    throw new Error(`invalid JSON in ${MANIFEST_FILENAME}`)
  }

  if (manifest.packageVersion !== PACKAGE_VERSION) {
    throw new Error(`unsupported packageVersion: ${manifest.packageVersion ?? 'missing'}`)
  }
  if (manifest.format !== 'edges') {
    throw new Error(`unsupported format: ${manifest.format ?? 'missing'}`)
  }

  const summary = manifest.program ?? {}
  const needsFullParse = !summary.skater && !summary.season && !summary.title

  return { manifest, needsFullParse }
}

export async function readManifestFromFile(file: File): Promise<ManifestReadResult> {
  return readManifestFromPackage(new Uint8Array(await file.arrayBuffer()))
}
