/**
 * Vault scan must not call requestPermission without user gesture (library boot).
 * Run: npx vite-node scripts/vault-permission-test.ts
 */

import {
  scanVaultDirectory,
  vaultDirectoryReadAccess,
} from '../src/lib/document/library/vault'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function mockVaultHandle() {
  let requestCalled = false
  const handle = {
    name: 'Programs',
    kind: 'directory' as const,
    queryPermission: async () => 'prompt' as PermissionState,
    requestPermission: async () => {
      requestCalled = true
      return 'granted' as PermissionState
    },
    values: async function* () {},
  } as FileSystemDirectoryHandle
  return { handle, wasRequested: () => requestCalled, reset: () => { requestCalled = false } }
}

async function main() {
  const vault = mockVaultHandle()

  const bootScan = await scanVaultDirectory(vault.handle)
  check('boot scan skips requestPermission', !vault.wasRequested())
  check('boot scan returns empty when prompt', bootScan.rows.length === 0)
  check('boot scan not accessible when prompt', !bootScan.accessible)

  vault.reset()
  await scanVaultDirectory(vault.handle, { requestPermission: true })
  check('rescan may call requestPermission', vault.wasRequested())

  vault.reset()
  const granted = await vaultDirectoryReadAccess(vault.handle, { request: false })
  check('query-only returns false on prompt', !granted)
  check('query-only does not request', !vault.wasRequested())

  if (failed) {
    console.error(`[ERROR]: ${failed} vault permission test(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: vault-permission-test passed')
}

void main()
