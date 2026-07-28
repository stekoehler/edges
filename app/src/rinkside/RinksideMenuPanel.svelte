<script lang="ts">
  import type { Snippet } from 'svelte'
  import { tick } from 'svelte'
  import { fitDropdownBelowTrigger } from '../lib/studio/menuPosition'
  import { portal } from '../lib/studio/portalAction'

  interface Props {
    open: boolean
    triggerEl: HTMLElement | undefined
    onClose?: () => void
    children: Snippet
    panelClass?: string
  }

  let { open, triggerEl, onClose, children, panelClass = '' }: Props = $props()

  let panelEl: HTMLDivElement | undefined = $state()
  let menuPos = $state({ left: 0, top: 0 })

  function containsTarget(target: Node | null): boolean {
    if (!target) return false
    return Boolean(triggerEl?.contains(target) || panelEl?.contains(target))
  }

  function onDocPointerDown(event: PointerEvent) {
    if (!open) return
    if (!containsTarget(event.target as Node)) onClose?.()
  }

  function onDocClick(event: MouseEvent) {
    if (!open) return
    if (!containsTarget(event.target as Node)) onClose?.()
  }

  function onDocKey(event: KeyboardEvent) {
    if (event.key === 'Escape' && open) {
      event.stopPropagation()
      onClose?.()
    }
  }

  function syncMenuPos() {
    if (!open || !triggerEl || !panelEl) return
    menuPos = fitDropdownBelowTrigger(triggerEl, panelEl)
  }

  $effect(() => {
    if (!open) return
    let cancelled = false
    void (async () => {
      await tick()
      if (cancelled) return
      syncMenuPos()
    })()
    const onLayout = () => syncMenuPos()
    window.addEventListener('resize', onLayout)
    window.addEventListener('scroll', onLayout, true)
    return () => {
      cancelled = true
      window.removeEventListener('resize', onLayout)
      window.removeEventListener('scroll', onLayout, true)
    }
  })
</script>

<svelte:window onpointerdown={onDocPointerDown} onclick={onDocClick} onkeydown={onDocKey} />

{#if open && triggerEl}
  <div
    bind:this={panelEl}
    use:portal
    class="rinkside-menu-panel rinkside-menu-panel--portaled {panelClass}"
    role="menu"
    style:left="{menuPos.left}px"
    style:top="{menuPos.top}px"
    onpointerdown={(event) => event.stopPropagation()}
    onclick={(event) => event.stopPropagation()}
  >
    {@render children()}
  </div>
{/if}
