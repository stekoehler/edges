/**
 * US number display helpers.
 * Run: npx vite-node scripts/format-number-test.ts
 */
import {
  formatDecimal,
  formatInteger,
  formatNumber,
  parseDecimalInput,
} from '../src/lib/studio/formatNumber'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

assert(formatDecimal(7.5) === '7.50', 'decimal uses period')
assert(formatDecimal(1234.5) === '1,234.50', 'thousands comma + decimal period')
assert(formatInteger(12000) === '12,000', 'integer thousands')
assert(formatNumber(3.5, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) === '3.5', 'single decimal')
assert(parseDecimalInput('1,234.56') === 1234.56, 'parse US input')
assert(parseDecimalInput('7,25') === 7.25, 'parse EU decimal comma')

/** Cross-surface: protocol table + inspector must show the same BV string. */
const sampleBv = 10.3
const tableBv = formatDecimal(sampleBv)
const inspectorBv = formatDecimal(sampleBv, 2)
assert(tableBv === inspectorBv, 'BV renders identically in table and inspector')
assert(formatDecimal(1.3) === '1.30', 'BV uses period decimal not locale comma')

if (failed > 0) {
  process.exit(1)
}
process.stdout.write(JSON.stringify({ ok: true }) + '\n')
