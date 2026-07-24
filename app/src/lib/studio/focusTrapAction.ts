/** Trap Tab focus within a container (settings overlay, dialogs). */

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

function focusableIn(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => !el.hidden && el.getAttribute('aria-hidden') !== 'true',
  )
}

export function focusTrap(node: HTMLElement) {
  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== 'Tab') return
    const items = focusableIn(node)
    if (items.length === 0) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  node.addEventListener('keydown', onKeyDown)
  return {
    destroy() {
      node.removeEventListener('keydown', onKeyDown)
    },
  }
}

/** Focus the first focusable element inside a container. */
export function focusFirstIn(root: HTMLElement): void {
  const [first] = focusableIn(root)
  first?.focus()
}
