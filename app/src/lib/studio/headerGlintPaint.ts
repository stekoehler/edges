/** Pointer-tracked linear sheen — headers + subtle pane body follow-through. */

import { derivePointerSheen } from '../theme/gradientStrategies'
import type { Material } from '../theme/material'
import type { MaterialTier } from '../theme/materialTiers'
import { hexToRgb } from '../theme/oklch'
import type { ThemeMode } from '../theme/types'
import type { StudioThemePrefs } from './studioTheme'

let lastClientX = typeof window !== 'undefined' ? window.innerWidth * 0.5 : 0
const subscribers = new Set<() => void>()
let listening = false

function onWindowMove(ev: PointerEvent | MouseEvent) {
  lastClientX = ev.clientX
  for (const repaint of subscribers) repaint()
}

export function subscribeHeaderGlint(repaint: () => void): () => void {
  subscribers.add(repaint)
  if (typeof window !== 'undefined' && !listening) {
    window.addEventListener('pointermove', onWindowMove, { passive: true })
    window.addEventListener('mousemove', onWindowMove, { passive: true })
    listening = true
  }
  return () => {
    subscribers.delete(repaint)
    if (subscribers.size === 0 && typeof window !== 'undefined' && listening) {
      window.removeEventListener('pointermove', onWindowMove)
      window.removeEventListener('mousemove', onWindowMove)
      listening = false
    }
  }
}

export function pointerSheenActive(material: Material): boolean {
  return (
    material.pointer.axis === 'position' &&
    material.pointer.influence > 0 &&
    (material.gradient.kind === 'metalSweep' || material.gradient.kind === 'iridescent')
  )
}

/** @deprecated */
export const headerGlintActive = pointerSheenActive

function surfaceConfig(surface: string | undefined): { tier: MaterialTier; strength: number } {
  switch (surface) {
    case 'chrome':
      return { tier: 'chrome', strength: 1 }
    case 'pane':
      return { tier: 'paneBody', strength: 0.42 }
    default:
      return { tier: 'paneHeader', strength: 1 }
  }
}

function accentRgbForPrefs(prefs: Pick<StudioThemePrefs, 'anchors'>): string {
  const rgb = hexToRgb(prefs.anchors.chrome)
  if (!rgb) return '118, 159, 205'
  return `${rgb.r}, ${rgb.g}, ${rgb.b}`
}

export function paintPointerSheenBackground(
  prefs: Pick<StudioThemePrefs, 'material' | 'mode' | 'anchors'>,
  shellRect: Pick<DOMRect, 'left' | 'width'>,
  surface: string | undefined,
  clientX: number,
): string | null {
  const { material, mode } = prefs
  if (!pointerSheenActive(material)) return null
  if (shellRect.width <= 0) return null

  const { tier, strength } = surfaceConfig(surface)
  const pointerT = (clientX - shellRect.left) / shellRect.width
  return derivePointerSheen(material, tier, { mode, accentRgb: accentRgbForPrefs(prefs) }, pointerT, material.pointer.influence, strength)
}

/** @deprecated */
export const paintHeaderGlintBackground = paintPointerSheenBackground

export function repaintPointerSheenShell(
  prefs: Pick<StudioThemePrefs, 'material' | 'mode' | 'anchors'>,
  shell: HTMLElement,
  clientX: number = lastClientX,
): void {
  const bg = paintPointerSheenBackground(prefs, shell.getBoundingClientRect(), shell.dataset.surface, clientX)
  if (!bg) {
    shell.classList.remove('material-pointer-sheen-active')
    shell.style.removeProperty('--material-pointer-sheen-layer')
    shell.style.removeProperty('--material-pointer-sheen-blend')
    return
  }
  const { material, mode } = prefs
  shell.classList.add('material-pointer-sheen-active')
  shell.style.setProperty('--material-pointer-sheen-layer', bg)
  shell.style.setProperty(
    '--material-pointer-sheen-blend',
    material.gradient.kind === 'iridescent' && mode === 'dark' ? 'screen' : 'soft-light',
  )
}

/** @deprecated */
export const repaintHeaderGlintShell = repaintPointerSheenShell

/** Test hook */
export function setHeaderGlintClientXForTest(x: number) {
  lastClientX = x
  for (const repaint of subscribers) repaint()
}
