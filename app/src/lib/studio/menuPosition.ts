/** Keep context menus inside the viewport (flip above cursor when needed). */

import { contextMenuMinLeftPx } from './floatPaneRail'
import type { StudioLayoutSnapshot } from './studioLayoutContext'

const MARGIN = 8

export interface FitMenuOptions {
  /** Minimum viewport `left` (e.g. floating pane rail gutter). */
  minLeftPx?: number
}

export function fitDropdownBelowTrigger(
  trigger: HTMLElement,
  menuEl: HTMLElement,
  gap = 4,
): { left: number; top: number } {
  const tr = trigger.getBoundingClientRect()
  const w = menuEl.offsetWidth
  const h = menuEl.offsetHeight
  const vw = window.innerWidth
  const vh = window.innerHeight

  let left = tr.right - w
  let top = tr.bottom + gap

  if (left < MARGIN) left = MARGIN
  if (left + w + MARGIN > vw) left = Math.max(MARGIN, vw - w - MARGIN)
  if (top + h + MARGIN > vh) top = Math.max(MARGIN, tr.top - h - gap)
  if (top < MARGIN) top = MARGIN

  return { left, top }
}

export function fitMenuInViewport(
  clientX: number,
  clientY: number,
  menuEl: HTMLElement,
  options?: FitMenuOptions,
): { left: number; top: number } {
  const w = menuEl.offsetWidth
  const h = menuEl.offsetHeight
  const vw = window.innerWidth
  const vh = window.innerHeight
  const floorLeft = options?.minLeftPx ?? MARGIN

  let left = Math.max(clientX, floorLeft)

  if (left + w + MARGIN > vw) left = Math.max(floorLeft, vw - w - MARGIN)
  if (left < floorLeft) left = floorLeft

  let top = clientY

  if (top + h + MARGIN > vh) top = Math.max(MARGIN, clientY - h)
  if (top < MARGIN) top = MARGIN

  return { left, top }
}

/** Context menus — reserve the floating rail gutter when minimized panes exist. */
export function fitContextMenuInViewport(
  clientX: number,
  clientY: number,
  menuEl: HTMLElement,
  layout: StudioLayoutSnapshot | null,
): { left: number; top: number } {
  return fitMenuInViewport(clientX, clientY, menuEl, {
    minLeftPx: contextMenuMinLeftPx(layout),
  })
}
