/** Shape checks for blank program factory. */

import { createBlankProgram } from '../src/lib/package/programFactory'
import { CURRENT_PROGRAM_FORMAT_VERSION } from '../src/lib/package/formatVersion'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const blank = createBlankProgram()
assert(blank.formatVersion === CURRENT_PROGRAM_FORMAT_VERSION, 'formatVersion from SOT')
assert(Boolean(blank.documentId), 'documentId assigned at creation')
assert(blank.meta?.title === 'Untitled program', 'default title')
assert(blank.events.length === 0, 'empty events')
// Rule 502: junior short program is 2:40, taken from the default ruleset.
assert(blank.music.durationSec === 160, 'length comes from the ruleset')
assert(blank.rink?.origin === 'center', 'Olympic center origin')
assert(blank.rink?.axes === 'x_long_y_short_z_up', 'rink axes set (schema-required field)')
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
