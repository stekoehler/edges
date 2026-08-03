/**
 * RinksideApp — appearance-import banner must not reappear on every projection re-emit.
 *
 * projection re-emits on every playhead tick during playback (currentTime.subscribe), not
 * just on document load. The banner-visibility logic used to re-derive `showAppearanceBanner`
 * unconditionally on every emit, so dismissing it mid-playback was undone by the very next
 * tick — effectively un-dismissable. Fixed to only raise the banner on a genuine document
 * transition (documentId change).
 */
import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import { get } from 'svelte/store'
import { program } from '../src/lib/document/core'
import { currentTime } from '../src/lib/document/domains/transportStore'
import { musicNotice } from '../src/lib/document/domains/musicStore'
import { packageNotice } from '../src/lib/package/packageNotice'
import { RINKSIDE_APPEARANCE_IMPORTED_KEY } from '../src/rinkside/loadCoachAppearance'
import type { ProgramDocument } from '../src/lib/types'
import RinksideApp from './RinksideApp.svelte'

// Node's own built-in `localStorage` global can shadow happy-dom's in this project's Node
// version (same gap documented for the vite-node script suite) — use a plain in-memory shim.
const localStorageMem = new Map<string, string>()
;(globalThis as { localStorage?: Storage }).localStorage = {
  getItem: (k) => localStorageMem.get(k) ?? null,
  setItem: (k, v) => {
    localStorageMem.set(k, v)
  },
  removeItem: (k) => {
    localStorageMem.delete(k)
  },
  clear: () => localStorageMem.clear(),
  key: () => null,
  length: 0,
} as Storage

function fixture(documentId: string): ProgramDocument {
  return {
    formatVersion: '0.4',
    discipline: 'singles',
    documentId,
    rink: { standard: 'iso_60x30', units: 'meters', origin: 'center', axes: 'x_long_y_short_z_up' },
    music: { durationSec: 180 },
    meta: { title: 'Banner test' },
    events: [],
  }
}

describe('RinksideApp appearance banner', () => {
  beforeEach(() => {
    localStorage.removeItem(RINKSIDE_APPEARANCE_IMPORTED_KEY)
    program.set(null)
    currentTime.set(0)
  })

  it('dismissing the banner survives a playhead tick (projection re-emit)', async () => {
    render(RinksideApp)
    program.set(fixture('doc-banner-1'))

    expect(await screen.findByText(/import display settings/i)).toBeTruthy()

    const dismiss = screen.getByLabelText('Dismiss')
    await fireEvent.click(dismiss)
    expect(screen.queryByText(/import display settings/i)).toBeNull()

    // Simulate a playback tick — projection re-emits, same document, nothing else changed.
    currentTime.set(get(currentTime) + 0.25)
    await Promise.resolve()

    expect(screen.queryByText(/import display settings/i)).toBeNull()
  })

  it('still shows the banner again for a genuinely different document', async () => {
    render(RinksideApp)
    program.set(fixture('doc-banner-2'))
    expect(await screen.findByText(/import display settings/i)).toBeTruthy()
    await fireEvent.click(screen.getByLabelText('Dismiss'))
    expect(screen.queryByText(/import display settings/i)).toBeNull()

    program.set(fixture('doc-banner-3'))
    expect(await screen.findByText(/import display settings/i)).toBeTruthy()
  })
})

describe('RinksideApp load-time notices', () => {
  beforeEach(() => {
    localStorage.setItem(RINKSIDE_APPEARANCE_IMPORTED_KEY, '1')
    program.set(null)
    packageNotice.set(null)
    musicNotice.set(null)
  })

  it('surfaces a package schema/version warning — the same signal Studio shows', async () => {
    packageNotice.set('This file was saved with a newer EDGES version. Some details may not appear.')
    render(RinksideApp)
    program.set(fixture('doc-notice-1'))

    expect(await screen.findByText(/newer EDGES version/i)).toBeTruthy()
  })

  it('surfaces a missing-music warning', async () => {
    musicNotice.set('Music not bundled — import or re-link audio')
    render(RinksideApp)
    program.set(fixture('doc-notice-2'))

    expect(await screen.findByText(/music not bundled/i)).toBeTruthy()
  })
})
