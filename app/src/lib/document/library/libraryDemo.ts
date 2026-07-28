/**
 * Bundled sample program row for empty / first-visit library.
 */

import type { LibraryProgramRef } from './types'

export const LIBRARY_DEMO_DOCUMENT_ID = 'edges-library-demo-v1'

const DEMO_DISMISSED_KEY = 'edges.library.demoDismissed.v1'
const INTRO_SEEN_KEY = 'edges.library.introSeen.v1'

let _testDemoDismissed: boolean | undefined = undefined
let _testIntroSeen: boolean | undefined = undefined

export function _resetLibraryDemoPrefsForTests(): void {
  _testDemoDismissed = false
  _testIntroSeen = false
  try {
    localStorage.removeItem(DEMO_DISMISSED_KEY)
    localStorage.removeItem(INTRO_SEEN_KEY)
  } catch {
    /* ignore */
  }
}

export function _clearLibraryDemoPrefsTestMode(): void {
  _testDemoDismissed = undefined
  _testIntroSeen = undefined
}

export const LIBRARY_DEMO_DISPLAY_NAME = 'example.junior-ladies-sp.edges'

export function buildLibraryDemoRow(): LibraryProgramRef {
  return {
    documentId: LIBRARY_DEMO_DOCUMENT_ID,
    displayName: LIBRARY_DEMO_DISPLAY_NAME,
    title: 'Sample — Junior Ladies SP (demo)',
    skater: '',
    season: '2025-26',
    lastOpenedAt: Number.MAX_SAFE_INTEGER,
    source: 'opened',
    isDemoSample: true,
    library: {
      rulesetLabel: 'Junior · Women · Short Program · 25/26',
      complianceStatus: 'pass',
      stampedAt: '2026-07-17T00:00:00Z',
    },
  }
}

export function isLibraryDemoDismissed(): boolean {
  if (_testDemoDismissed !== undefined) return _testDemoDismissed
  try {
    return localStorage.getItem(DEMO_DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

export function dismissLibraryDemo(): void {
  if (_testDemoDismissed !== undefined) {
    _testDemoDismissed = true
    return
  }
  try {
    localStorage.setItem(DEMO_DISMISSED_KEY, '1')
  } catch {
    /* best-effort */
  }
}

export function wasLibraryIntroSeen(): boolean {
  if (_testIntroSeen !== undefined) return _testIntroSeen
  try {
    return localStorage.getItem(INTRO_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markLibraryIntroSeen(): void {
  if (_testIntroSeen !== undefined) {
    _testIntroSeen = true
    return
  }
  try {
    localStorage.setItem(INTRO_SEEN_KEY, '1')
  } catch {
    /* best-effort */
  }
}

/** Show bundled demo row when library is empty or coach has not completed first library visit. */
export function shouldInjectLibraryDemoRow(coachProgramCount: number): boolean {
  if (isLibraryDemoDismissed()) return false
  if (coachProgramCount === 0) return true
  return !wasLibraryIntroSeen()
}

export function injectLibraryDemoRow(programs: LibraryProgramRef[]): LibraryProgramRef[] {
  const coachPrograms = programs.filter((p) => !p.isDemoSample)
  if (!shouldInjectLibraryDemoRow(coachPrograms.length)) {
    return coachPrograms
  }
  return [buildLibraryDemoRow(), ...coachPrograms]
}
