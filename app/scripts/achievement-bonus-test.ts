/**
 * Advanced Novice achievement bonus.
 * Run: npx vite-node scripts/achievement-bonus-test.ts
 */
import { loadRequirementsProfile } from '../src/lib/data/registry'
import {
  achievementBonusPoints,
  achievementProgress,
} from '../src/lib/engine/jumpAchievementBonus'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

const SP_ID = 'isu.singles.2026-27.advanced-novice.ladies.sp'
const FS_ID = 'isu.singles.2026-27.advanced-novice.ladies.fs'
const spProfile = loadRequirementsProfile(SP_ID)
const fsProfile = loadRequirementsProfile(FS_ID)

function el(id: string, code: string, type: 'jump' | 'jump_combo', start: number): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec: start, durationSec: 3 },
    element: { code, type },
  }
}

function spDoc(axel: string, solo: string, combo: string): ProgramDocument {
  return {
    formatVersion: '0.4',
    segment: 'short',
    music: { durationSec: 140 },
    ruleset: { id: SP_ID, mode: 'manual' },
    events: [
      el('j1', axel, 'jump', 10),
      el('j2', solo, 'jump', 20),
      el('j3', combo, 'jump_combo', 30),
    ],
  }
}

assert(achievementBonusPoints(spDoc('2A', '3Lz', '2Lo+2T'), spProfile) === 2, 'SP 2A + triple = +2')
assert(achievementBonusPoints(spDoc('2A', '2Lz', '2Lo+2T'), spProfile) === 1, 'SP 2A only = +1')

const fsDoc: ProgramDocument = {
  formatVersion: '0.4',
  segment: 'free',
  music: { durationSec: 180 },
  ruleset: { id: FS_ID, mode: 'manual' },
  events: [
    el('j1', '2A', 'jump', 10),
    el('j2', '3Lz', 'jump', 20),
    el('j3', '3F', 'jump', 30),
    el('j4', '2Lo+2T', 'jump_combo', 40),
    el('j5', '2S+2T', 'jump_combo', 50),
  ],
}

assert(achievementBonusPoints(fsDoc, fsProfile) === 3, 'FS 2A + 2 triple types = +3')

const fsTwoLz: ProgramDocument = {
  ...fsDoc,
  events: [
    el('j1', '2A', 'jump', 10),
    el('j2', '3Lz', 'jump', 20),
    el('j3', '3Lz', 'jump', 30),
    el('j4', '2Lo+2T', 'jump_combo', 40),
    el('j5', '2S+2T', 'jump_combo', 50),
  ],
}
assert(achievementBonusPoints(fsTwoLz, fsProfile) === 2, 'FS two 3Lz only one triple type counts')

const progress = achievementProgress(spDoc('2A', '3Lz', '2Lo+2T'), spProfile)
assert(progress?.earned === 2 && progress.maxTotal === 2, 'achievement progress complete')

if (failed > 0) {
  console.error(`[ERROR]: ${failed} achievement bonus test(s) failed`)
  process.exit(1)
}
console.log('[OK]: achievement bonus tests passed')
