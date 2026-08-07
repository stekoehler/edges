/**
 * What the receive surface owes the public: it sends nothing anywhere, and it carries the legal
 * footer a direct-entry page has to carry.
 * Run: npx vite-node scripts/receive-no-egress-test.ts
 *
 * edges-studio.com claims, publicly, that no backend holds a coach's work and that nobody sees a
 * program unless she hands it over. The receive flow moves program bytes around, so it is exactly
 * where that claim would quietly stop being true — an upload added "just to make sharing easier"
 * would falsify the privacy page without anyone noticing.
 *
 * The deployed CSP (`public/_headers`, `connect-src 'self'`) is the runtime backstop. This is the
 * merge-time one, so the breach is caught before it ships rather than after.
 *
 * Modelled on storage-share-isolation-test.ts.
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

/** Every module a received program's bytes pass through. */
const RECEIVE_PATH = [
  'src/receive/main.ts',
  'src/lib/receive/programDrop.ts',
  'src/lib/document/storage/incomingProgram.ts',
  'src/lib/document/library/keepProgram.ts',
]

/**
 * Matched as call syntax rather than bare words, so prose in the surrounding comments — which
 * discusses fetching and uploading at length — does not trip the check.
 */
const EGRESS = [
  'fetch(',
  'XMLHttpRequest',
  'WebSocket',
  'sendBeacon',
  'EventSource',
  'navigator.connection',
]

function main() {
  for (const rel of RECEIVE_PATH) {
    const src = readFileSync(resolve(rel), 'utf8')
    for (const needle of EGRESS) {
      check(`${rel} does not use ${needle}`, !src.includes(needle))
    }
    check(`${rel} has no absolute http URL in code`, !/['"`]https?:\/\//.test(src))
  }

  // The receive page itself: nothing loaded from, or posted to, anywhere else.
  const html = readFileSync(resolve('open/index.html'), 'utf8')
  check('receive page loads no third-party script', !/<script[^>]+src=["']https?:/i.test(html))
  // Only link tags that actually *fetch* something. `rel="canonical"` is an off-origin URL by
  // definition and downloads nothing.
  const fetchingLinks = html.match(/<link[^>]*>/gi) ?? []
  check(
    'receive page fetches no asset from another host',
    !fetchingLinks.some(
      (tag) =>
        /rel=["'](stylesheet|preload|prefetch|modulepreload|preconnect|dns-prefetch)["']/i.test(tag) &&
        /href=["']https?:/i.test(tag),
    ),
  )
  check('receive page has no form to post to', !/<form/i.test(html))
  check('receive page embeds no iframe', !/<iframe/i.test(html))
  check('receive page is not indexed', /name=["']robots["'][^>]*noindex/i.test(html))

  // § 5 DDG: leicht erkennbar, unmittelbar erreichbar, ständig verfügbar — from every page a
  // stranger can land on, and this one is reached from a colleague's link without ever passing
  // the landing page whose footer would otherwise cover it.
  check('receive page links the Impressum', /href=["']\/impressum\/["']/.test(html))
  check('receive page links the Datenschutzerklärung', /href=["']\/datenschutz\/["']/.test(html))
  for (const page of ['public/impressum/index.html', 'public/datenschutz/index.html']) {
    check(`${page} exists to be linked`, readFileSync(resolve(page), 'utf8').length > 0)
  }

  // The CSP that backs all of the above at runtime. If this line ever loosens, the assertion
  // should be the thing that argues about it.
  const headers = readFileSync(resolve('public/_headers'), 'utf8')
  check("deployed CSP still pins connect-src to 'self'", headers.includes("connect-src 'self'"))

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: receive-no-egress-test passed')
}

main()
