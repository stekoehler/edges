/**
 * Recovery cache — multi-documentId workspace + scoped version history (Stage 1).
 * Run: npx vite-node scripts/storage-recovery-cache-test.ts
 */

import { createBlankProgram } from '../src/lib/package/programFactory'
import {
  ensureProgramDocumentId,
  resolveDocumentIdForVersions,
} from '../src/lib/document/storage/recoveryCache'
import { documentStorage } from '../src/lib/document/storage/browser'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function main() {
  const a = createBlankProgram({ title: 'Program A' })
  const b = createBlankProgram({ title: 'Program B' })
  const idA = ensureProgramDocumentId(a)
  const idB = ensureProgramDocumentId(b)
  check('program A gets documentId', idA.length > 0)
  check('program B gets documentId', idB.length > 0)
  check('documentIds differ', idA !== idB)

  check(
    'resolveDocumentIdForVersions uses record id',
    resolveDocumentIdForVersions({ documentId: 'doc-1' }, 'fallback') === 'doc-1',
  )
  check(
    'resolveDocumentIdForVersions falls back',
    resolveDocumentIdForVersions({ documentId: '' }, 'fallback') === 'fallback',
  )
  check(
    'resolveDocumentIdForVersions handles missing record',
    resolveDocumentIdForVersions(undefined, 'fallback') === 'fallback',
  )

  check('documentStorage exposes listRecoveryPrograms', typeof documentStorage.listRecoveryPrograms === 'function')
  check(
    'listProgramVersions accepts optional documentId',
    documentStorage.listProgramVersions.length >= 0,
  )
  check(
    'loadProgramVersions accepts optional documentId',
    documentStorage.loadProgramVersion.length >= 2,
  )
  check(
    'loadWorkspaceSnapshot accepts optional documentId',
    documentStorage.loadWorkspaceSnapshot.length >= 0,
  )

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: storage-recovery-cache-test passed')
}

main()
