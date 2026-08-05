/**
 * Random UUID — Web Crypto when available, `getRandomValues` otherwise.
 *
 * `crypto.randomUUID` is gated to secure contexts, so it is simply absent on iOS Safari over LAN
 * HTTP (phone testing against the dev server) even though `crypto` itself exists. Calling it there
 * throws "crypto.randomUUID is not a function" — which, reached from Studio's boot path, is a
 * white screen rather than a degraded feature.
 *
 * `crypto.getRandomValues` is *not* secure-context gated, so the fallback is still a properly
 * random RFC 4122 v4 UUID rather than something weaker; only a runtime with no `crypto` at all
 * (some Node/test paths) drops to `Math.random`.
 *
 * Companion to sha256.ts, which handles the same insecure-context gap for SubtleCrypto.
 */

function fromRandomValues(): string | null {
  if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.getRandomValues) return null
  const bytes = new Uint8Array(16)
  globalThis.crypto.getRandomValues(bytes)
  // RFC 4122 §4.4: version 4, variant 10xx.
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0'))
  return (
    `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-` +
    `${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`
  )
}

function fromMathRandom(): string {
  const hex = Array.from({ length: 16 }, () =>
    Math.floor(Math.random() * 256)
      .toString(16)
      .padStart(2, '0'),
  )
  return (
    `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-4${hex.slice(6, 8).join('').slice(1)}-` +
    `a${hex.slice(8, 10).join('').slice(1)}-${hex.slice(10, 16).join('')}`
  )
}

/** A v4 UUID. Never throws, whatever the context. */
export function randomId(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  return fromRandomValues() ?? fromMathRandom()
}

/** Exposed for tests — true when the native secure-context API is being used. */
export function randomIdUsesWebCrypto(): boolean {
  return typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function'
}
