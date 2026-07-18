/** Shape checks for blank program factory. */

import { createBlankProgram } from '../src/lib/package/programFactory'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const blank = createBlankProgram()
assert(blank.formatVersion === '0.4', 'formatVersion 0.4')
assert(blank.meta?.title === 'Untitled program', 'default title')
assert(blank.events.length === 0, 'empty events')
assert(blank.music.durationSec === 150, '150s placeholder duration')
assert(blank.rink?.origin === 'center', 'Olympic center origin')
assert(blank.segment === 'short', 'default segment short')
assert(blank.competition?.category === 'junior', 'default category')
assert(blank.ruleset?.mode === 'auto', 'auto ruleset mode')
assert(Boolean(blank.ruleset?.id), 'ruleset id set')
assert(blank.competition?.season === '2026-27', 'default season 2026-27')

const custom = createBlankProgram({
  title: 'Test SP',
  durationSec: 160,
  rulesetMode: 'manual',
  rulesetId: 'custom.ruleset',
  syncDuration: false,
})
assert(custom.meta?.title === 'Test SP', 'custom title')
assert(custom.music.durationSec === 160, 'custom duration')
assert(custom.ruleset?.id === 'custom.ruleset', 'custom ruleset')

console.log('[SUCCESS]: program-factory-test passed')
