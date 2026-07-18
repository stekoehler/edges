/**
 * CI scratch export runner — pack/unpack coach-built fixture in TypeScript.
 * Usage (from app/): npx vite-node scripts/scratch-export.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { packProgram, unpackPackage } from '../src/lib/package/edges'
import type { ProgramDocument } from '../src/lib/types'

const fixturePath = resolve(import.meta.dirname, '../../data/fixtures/scratch.coach-built.json')

function fail(error: string) {
  process.stdout.write(JSON.stringify({ ok: false, error }) + '\n')
  process.exit(1)
}

const doc = JSON.parse(readFileSync(fixturePath, 'utf-8')) as ProgramDocument

try {
  const packed = await packProgram(doc)
  const loaded = await unpackPackage(packed)
  const out = loaded.program

  if (!out.music?.audioRef?.startsWith('sha256:')) {
    fail('audioRef not content hash')
  }
  if (out.events.length !== doc.events.length) {
    fail(`event count ${out.events.length} != ${doc.events.length}`)
  }
  if (JSON.stringify(out.chapters) !== JSON.stringify(doc.chapters)) {
    fail('chapters changed')
  }

  const pathEvent = out.events.find((e) => e.id === 'e2')
  const srcPath = doc.events.find((e) => e.id === 'e2')
  if (JSON.stringify(pathEvent?.pathCurve) !== JSON.stringify(srcPath?.pathCurve)) {
    fail('pathCurve changed')
  }

  const theat = out.events.find((e) => e.id === 't1')
  const srcTheat = doc.events.find((e) => e.id === 't1')
  if (JSON.stringify(theat?.beat) !== JSON.stringify(srcTheat?.beat)) {
    fail('theatrical beat changed')
  }

  process.stdout.write(JSON.stringify({ ok: true, title: out.meta?.title }) + '\n')
} catch (err) {
  fail(err instanceof Error ? err.message : String(err))
}
