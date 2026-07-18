/**
 * CI package validation — reject corrupt or incomplete .edges archives.
 * Usage (from app/): npx vite-node scripts/package-validate-test.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { zipSync } from 'fflate'

import { loadPackageFile, unpackPackage, validateLoadedPackage } from '../src/lib/package/edges'
import type { ProgramDocument } from '../src/lib/types'

const fixturePath = resolve(import.meta.dirname, '../../data/fixtures/scratch.coach-built.json')

function fail(error: string) {
  process.stdout.write(JSON.stringify({ ok: false, error }) + '\n')
  process.exit(1)
}

async function expectThrows(label: string, fn: () => Promise<unknown>, needle: string) {
  try {
    await fn()
    fail(`${label}: expected throw`)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (!msg.includes(needle)) fail(`${label}: expected "${needle}" in "${msg}"`)
  }
}

const doc = JSON.parse(readFileSync(fixturePath, 'utf-8')) as ProgramDocument

const validZip = zipSync({
  'manifest.json': new TextEncoder().encode(
    JSON.stringify({
      packageVersion: '1.0',
      format: 'edges',
      createdUtc: '2026-01-01T00:00:00Z',
      exportedBy: 'test',
      program: { filename: 'program.json', formatVersion: doc.formatVersion },
    }),
  ),
  'program.json': new TextEncoder().encode(JSON.stringify(doc)),
})
await unpackPackage(validZip)

await expectThrows('missing manifest', async () => {
  const zip = zipSync({
    'program.json': new TextEncoder().encode(JSON.stringify(doc)),
  })
  return unpackPackage(zip)
}, 'missing manifest.json')

await expectThrows('missing events', async () => {
  const bad = { ...doc }
  delete (bad as { events?: unknown }).events
  validateLoadedPackage(
    {
      packageVersion: '1.0',
      format: 'edges',
      createdUtc: '2026-01-01T00:00:00Z',
      exportedBy: 'test',
      program: { filename: 'program.json', formatVersion: doc.formatVersion },
    },
    bad,
  )
}, 'program missing required key: events')

const emptyFile = new File([], 'empty.edges', { type: 'application/zip' })
await expectThrows('empty file', () => loadPackageFile(emptyFile), 'empty')

process.stdout.write(JSON.stringify({ ok: true }) + '\n')
