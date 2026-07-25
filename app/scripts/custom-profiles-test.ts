/**
 * WP-G3 — custom profile library seam (in-memory localStorage round-trip).
 * Run: npx vite-node scripts/custom-profiles-test.ts
 */

const mem = new Map<string, string>()
if (typeof localStorage === 'undefined') {
  ;(globalThis as { localStorage?: Storage }).localStorage = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v)
    },
    removeItem: (k) => {
      mem.delete(k)
    },
    clear: () => mem.clear(),
    key: () => null,
    length: 0,
  } as Storage
}

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { get } from 'svelte/store'
import {
  applyCustomProfileToProgram,
  clearCustomProfileOnProgram,
  deleteCustomProfileTemplate,
  getCustomProfileTemplate,
  listCustomProfileTemplates,
  newCustomProfileTemplate,
  saveCustomProfileTemplate,
} from '../src/lib/compliance/customProfiles'
import { overlayWithRules } from '../src/lib/compliance/customProfileEditor'
import { createOtherRule } from '../src/lib/compliance/ruleTemplates'
import { program } from '../src/lib/document/core'
import type { ProgramDocument } from '../src/lib/types'

const ROOT = resolve(import.meta.dirname, '../..')
const FIXTURE = resolve(ROOT, 'data/fixtures/example.junior-ladies-sp.json')

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const baseDoc = JSON.parse(readFileSync(FIXTURE, 'utf-8')) as ProgramDocument
program.set(baseDoc)

const created = overlayWithRules(newCustomProfileTemplate('Test no features'), [
  createOtherRule('spin.features'),
])
saveCustomProfileTemplate(created)

const listed = listCustomProfileTemplates()
assert(listed.some((t) => t.id === created.id), 'template listed after save')

applyCustomProfileToProgram(created)
assert(get(program)?.ruleset?.overlay?.id === created.id, 'overlay attached to program')
assert(
  get(program)?.ruleset?.overlay?.extendsProfileId === baseDoc.ruleset?.id,
  'extendsProfileId set',
)

clearCustomProfileOnProgram()
assert(!get(program)?.ruleset?.overlay, 'overlay cleared from program')

deleteCustomProfileTemplate(created.id)
assert(!getCustomProfileTemplate(created.id), 'template deleted')

process.stdout.write(JSON.stringify({ ok: true, templateId: created.id }) + '\n')
