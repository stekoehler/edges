/**
 * WP-G4 — profile review localStorage seam + fixture runner.
 * Run: npx vite-node scripts/profile-review-test.ts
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

import {
  PROFILE_REVIEW_STORAGE_KEY,
  effectiveProfileReview,
  signOffProfile,
  clearProfileReview,
} from '../src/lib/compliance/profileReview'
import {
  profileHasGoldFixtures,
  runProfileFixtureSuite,
} from '../src/lib/compliance/profileFixtureRunner'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const testId = 'test.profile.review'
localStorage.removeItem(PROFILE_REVIEW_STORAGE_KEY)
clearProfileReview(testId)

assert(effectiveProfileReview(testId).status === 'pending', 'default pending')

signOffProfile(testId, 'test notes', ['legal-1'])
const signed = effectiveProfileReview(testId)
assert(signed.status === 'signed_off', 'signed off')
assert(signed.fixtureIds?.includes('legal-1'), 'fixture ids stored')

assert(profileHasGoldFixtures('isu.singles.2026-27.junior.ladies.sp'), 'JL SP has fixtures')
const suite = runProfileFixtureSuite('isu.singles.2026-27.junior.ladies.sp')
assert(suite != null && suite.allPassed, 'JL SP 2026-27 gold suite passes')

clearProfileReview(testId)
process.stdout.write(JSON.stringify({ ok: true }) + '\n')
