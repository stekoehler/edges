/** Attach liquid-glass shell dataset when studio DOM mounts (dock or float). */

import { get } from 'svelte/store'
import { studioTheme, syncStudioMaterialShell } from './studioTheme'

export function studioMaterialShellMount(_node: HTMLElement) {
  syncStudioMaterialShell(get(studioTheme).prefs)
  const unsub = studioTheme.subscribe(({ prefs }) => syncStudioMaterialShell(prefs))
  return {
    destroy() {
      unsub()
    },
  }
}
