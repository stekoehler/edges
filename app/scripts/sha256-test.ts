/**
 * SHA-256 helper — known vectors + insecure-context fallback path.
 * Run: npx vite-node scripts/sha256-test.ts
 */

import { sha256HexBytes, sha256UsesSubtleCrypto } from '../src/lib/crypto/sha256'

const VECTORS: Array<{ label: string; data: Uint8Array; hex: string }> = [
  {
    label: 'empty',
    data: new Uint8Array(0),
    hex: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  },
  {
    label: 'abc',
    data: new TextEncoder().encode('abc'),
    hex: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  },
]

let failed = 0

for (const { label, data, hex } of VECTORS) {
  const actual = await sha256HexBytes(data)
  if (actual !== hex) {
    console.error(`[FAIL]: ${label} expected ${hex}, got ${actual}`)
    failed++
  }
}

// Force fallback path even when Node has subtle (simulates iOS HTTP dev).
const subtle = globalThis.crypto?.subtle
if (subtle && globalThis.crypto) {
  Object.defineProperty(globalThis.crypto, 'subtle', { value: undefined, configurable: true })
  try {
    const fallback = await sha256HexBytes(new TextEncoder().encode('abc'))
    if (fallback !== VECTORS[1].hex) {
      console.error(`[FAIL]: fallback path expected ${VECTORS[1].hex}, got ${fallback}`)
      failed++
    }
  } finally {
    Object.defineProperty(globalThis.crypto, 'subtle', { value: subtle, configurable: true })
  }
}

if (failed) {
  console.error(`[ERROR]: ${failed} sha256 test(s) failed`)
  process.exit(1)
}

console.log(`[SUCCESS]: sha256 tests passed (subtle=${sha256UsesSubtleCrypto()})`)
