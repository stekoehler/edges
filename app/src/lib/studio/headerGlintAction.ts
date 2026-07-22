/** Pointer-tracked linear sheen on material shell ::before layers. */

import { get } from 'svelte/store'
import { repaintPointerSheenShell, subscribeHeaderGlint } from './headerGlintPaint'
import { studioTheme } from './studioTheme'

export function headerGlint(node: HTMLElement) {
  function repaint(clientX?: number) {
    repaintPointerSheenShell(get(studioTheme).prefs, node, clientX)
  }

  function onShellPointer(ev: PointerEvent) {
    repaint(ev.clientX)
  }

  const offWindow = subscribeHeaderGlint(() => repaint())
  const offTheme = studioTheme.subscribe(() => repaint())
  node.addEventListener('pointermove', onShellPointer, { passive: true })
  repaint()

  return {
    destroy() {
      offWindow()
      offTheme()
      node.removeEventListener('pointermove', onShellPointer)
      node.classList.remove('material-pointer-sheen-active')
      node.style.removeProperty('--material-pointer-sheen-layer')
      node.style.removeProperty('--material-pointer-sheen-blend')
    },
  }
}
