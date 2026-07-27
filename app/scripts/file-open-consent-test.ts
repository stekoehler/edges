/** File open consent — skip dialog when already authorized or dismissed. */
import { consentForOpenedHandleIfNeeded } from '../src/lib/document/fileAccessConsent'
import { createInMemoryFileHandle } from '../src/lib/document/storage/nativeFile'
import { DEFAULT_PACK_POLICY } from '../src/lib/document/storage/packPolicy'

function check(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const handle = createInMemoryFileHandle('test.edges')

void consentForOpenedHandleIfNeeded('doc-x', handle, DEFAULT_PACK_POLICY, {
  dismissedOpenConsent: new Set(['doc-x']),
}).then((consent) => {
  check(consent === null, 'dismissed program skips open consent')
  console.log('[SUCCESS]: file-open-consent-test passed')
})
