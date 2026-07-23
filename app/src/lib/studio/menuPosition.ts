/** Keep context menus inside the viewport (flip above cursor when needed). */

const MARGIN = 8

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
): { left: number; top: number } {
  const w = menuEl.offsetWidth
  const h = menuEl.offsetHeight
  const vw = window.innerWidth
  const vh = window.innerHeight

  let left = clientX
  let top = clientY

  if (left + w + MARGIN > vw) left = Math.max(MARGIN, vw - w - MARGIN)
  if (left < MARGIN) left = MARGIN

  if (top + h + MARGIN > vh) top = Math.max(MARGIN, clientY - h)
  if (top < MARGIN) top = MARGIN

  return { left, top }
}
