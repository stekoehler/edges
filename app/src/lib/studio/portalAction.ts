/** Move a node to a portal target (default document.body) for top-level stacking + backdrop-filter. */

export function portal(
  node: HTMLElement,
  target: HTMLElement | string = document.body,
): { destroy(): void } {
  const parent =
    typeof target === 'string'
      ? (document.querySelector(target) as HTMLElement | null) ?? document.body
      : target
  parent.appendChild(node)
  return {
    destroy() {
      node.remove()
    },
  }
}
