/** Material token schema v2 — key set and version. */

import {
  expectedSchemaTokenKeys,
  LEGACY_MATERIAL_TOKENS,
  MATERIAL_TOKEN_SCHEMA,
  tierToken,
} from '../src/lib/theme/materialTokenSchema'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(MATERIAL_TOKEN_SCHEMA === 2, 'schema version is 2')

const keys = expectedSchemaTokenKeys()
assert(keys.includes(tierToken('chrome', 'sheen')), 'chrome sheen token')
assert(keys.includes(tierToken('paneBody', 'sheen')), 'paneBody sheen token')
assert(keys.includes(LEGACY_MATERIAL_TOKENS.paneGradient), 'legacy pane gradient')
assert(keys.includes(LEGACY_MATERIAL_TOKENS.accentGradient), 'legacy accent gradient')

console.log('[SUCCESS]: material-token-schema-test passed')
