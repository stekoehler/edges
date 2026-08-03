/**
 * packageVersion is a version *gate*, not a structural check — E6 requires older files always
 * keep opening. validateLoadedPackage() and readManifestFromPackage() used to throw on ANY
 * packageVersion mismatch, meaning bumping PACKAGE_VERSION for an additive manifest field would
 * have made every previously-saved .edges file unopenable. Found while auditing the schema
 * migration path for the same silent-failure/scoping class already fixed elsewhere this session.
 *
 * Run: npx vite-node scripts/package-version-gate-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { zipSync } from 'fflate'

import { unpackPackage } from '../src/lib/package/edges'
import { readManifestFromPackage } from '../src/lib/package/readManifest'
import { PACKAGE_VERSION } from '../src/lib/package/formatVersion'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const fixturePath = resolve(import.meta.dirname, '../../data/fixtures/scratch.coach-built.json')
const doc = JSON.parse(readFileSync(fixturePath, 'utf-8')) as ProgramDocument

function zipWithPackageVersion(packageVersion: string) {
  return zipSync({
    'manifest.json': new TextEncoder().encode(
      JSON.stringify({
        packageVersion,
        format: 'edges',
        createdUtc: '2026-01-01T00:00:00Z',
        exportedBy: 'test',
        program: { filename: 'program.json', formatVersion: doc.formatVersion, title: doc.meta?.title },
      }),
    ),
    'program.json': new TextEncoder().encode(JSON.stringify(doc)),
  })
}

async function main() {
  const olderVersion = '0.1' // definitely older than any real PACKAGE_VERSION ("1.0"+)
  const newerVersion = '999.0'

  // Older packageVersion must open silently — no throw, no warning.
  const olderZip = zipWithPackageVersion(olderVersion)
  const olderResult = await unpackPackage(olderZip)
  check('older packageVersion opens without throwing', true) // reaching here already proves it
  check(
    'older packageVersion produces no packageVersion warning',
    !olderResult.warnings?.some((w) => w.includes('package format')),
  )

  // Missing packageVersion — same as "very old", must also open silently.
  const noVersionZip = zipSync({
    'manifest.json': new TextEncoder().encode(
      JSON.stringify({
        format: 'edges',
        createdUtc: '2026-01-01T00:00:00Z',
        exportedBy: 'test',
        program: { filename: 'program.json', formatVersion: doc.formatVersion },
      }),
    ),
    'program.json': new TextEncoder().encode(JSON.stringify(doc)),
  })
  await unpackPackage(noVersionZip)
  check('missing packageVersion opens without throwing', true)

  // Newer packageVersion must open with a warning, not throw.
  const newerZip = zipWithPackageVersion(newerVersion)
  const newerResult = await unpackPackage(newerZip)
  check(
    'newer packageVersion opens (does not throw) and warns',
    Boolean(newerResult.warnings?.some((w) => w.includes('newer EDGES package format'))),
  )

  // Same behavior for the lightweight manifest-only read path (vault listing).
  const olderManifest = readManifestFromPackage(olderZip)
  check('readManifestFromPackage accepts an older packageVersion', olderManifest.manifest.packageVersion === olderVersion)

  let newerManifestThrew = false
  try {
    readManifestFromPackage(newerZip)
  } catch {
    newerManifestThrew = true
  }
  check(
    'readManifestFromPackage still refuses a genuinely newer, unreadable packageVersion',
    newerManifestThrew,
  )

  // Sanity: today's real packageVersion still round-trips with no warning.
  const currentZip = zipWithPackageVersion(PACKAGE_VERSION)
  const currentResult = await unpackPackage(currentZip)
  check(
    'current packageVersion produces no package-format warning',
    !currentResult.warnings?.some((w) => w.includes('package format')),
  )

  if (failed) {
    console.error(`[ERROR]: ${failed} package-version-gate test(s) failed`)
    process.exit(1)
  }

  console.log('[OK]: package-version-gate tests passed')
}

main()
