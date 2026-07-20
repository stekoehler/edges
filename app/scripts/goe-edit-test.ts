import assert from 'node:assert/strict'
import { formatGoeSigned, GOE_MAX, GOE_MIN, GOE_STEP, snapGoe } from '../src/lib/studio/goeEdit'

assert.equal(snapGoe(0), 0)
assert.equal(snapGoe(0.12), 0)
assert.equal(snapGoe(0.13), 0.25)
assert.equal(snapGoe(-5.1), GOE_MIN)
assert.equal(snapGoe(5.1), GOE_MAX)
assert.equal(snapGoe(1.37), 1.25)
assert.equal(formatGoeSigned(1.25), '+1.25')
assert.equal(formatGoeSigned(-1), '-1.00')
assert.equal(formatGoeSigned(0), '0.00')

assert.equal(GOE_STEP, 0.25)

console.log(JSON.stringify({ ok: true }))
