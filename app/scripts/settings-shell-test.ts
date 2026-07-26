/** WP-C stage C1 — settings shell store + tab registry. */

import { get } from 'svelte/store'

import {
  closeSettings,
  openSettings,
  SETTINGS_TABS,
  settingsOpen,
  settingsTab,
  setSettingsTab,
  settingsTabDef,
  toggleSettings,
} from '../src/lib/studio/settingsShell'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(SETTINGS_TABS.length === 9, 'nine settings tabs registered')
assert(SETTINGS_TABS.some((t) => t.id === 'accessibility'), 'accessibility tab exists')
assert(SETTINGS_TABS.some((t) => t.id === 'appearance'), 'appearance tab exists')
assert(SETTINGS_TABS.some((t) => t.id === 'compliance'), 'compliance placeholder tab exists')

closeSettings()
assert(get(settingsOpen) === false, 'starts closed')

openSettings('layout')
assert(get(settingsOpen) === true, 'openSettings opens')
assert(get(settingsTab) === 'layout', 'openSettings sets tab')

setSettingsTab('glyphs')
assert(get(settingsTab) === 'glyphs', 'setSettingsTab')

assert(settingsTabDef('data').label === 'Data', 'settingsTabDef lookup')

toggleSettings()
assert(get(settingsOpen) === false, 'toggle closes when open')

toggleSettings('studio')
assert(get(settingsOpen) === true && get(settingsTab) === 'studio', 'toggle opens with tab')

closeSettings()

console.log('[SUCCESS]: settings-shell-test passed')
