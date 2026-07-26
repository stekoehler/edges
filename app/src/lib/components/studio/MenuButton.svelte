<script lang="ts">
  import type { Snippet } from 'svelte'
  import { tick } from 'svelte'
  import { fitDropdownBelowTrigger } from '../../studio/menuPosition'
  import { portal } from '../../studio/portalAction'

  interface Props {
    label: string
    disabled?: boolean
    compact?: boolean
    menu: Snippet
  }

  let { label, disabled = false, compact = false, menu }: Props = $props()

  let open = $state(false)
  let rootEl: HTMLDivElement | undefined = $state()
  let triggerEl: HTMLButtonElement | undefined = $state()
  let panelEl: HTMLDivElement | undefined = $state()
  let menuPos = $state({ left: 0, top: 0 })

  function toggle() {
    if (disabled) return
    open = !open
  }

  function close() {
    open = false
  }

  function containsMenuTarget(target: Node | null): boolean {
    if (!target) return false
    return Boolean(rootEl?.contains(target) || panelEl?.contains(target))
  }

  function onDocPointerDown(e: PointerEvent) {
    if (!open) return
    if (!containsMenuTarget(e.target as Node)) close()
  }

  function onDocClick(e: MouseEvent) {
    if (!open) return
    if (!containsMenuTarget(e.target as Node)) close()
  }

  function onDocKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      e.stopPropagation()
      close()
    }
  }

  function onPanelPointerDown(e: PointerEvent) {
    e.stopPropagation()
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

<div class="menu-root" bind:this={rootEl}>
  <button
    type="button"
    class="menu-trigger"
    class:open
    class:compact
    {disabled}
    bind:this={triggerEl}
    aria-haspopup="menu"
    aria-expanded={open}
    onclick={toggle}
  >
    {label}
    <span class="caret" aria-hidden="true">▾</span>
  </button>
  {#if open}
    <div
      bind:this={panelEl}
      use:portal
      class="menu-panel overlay-shell overlay-shell--dropdown material-shell-overlay"
      data-surface="overlay"
      role="menu"
      style:left="{menuPos.left}px"
      style:top="{menuPos.top}px"
      onpointerdown={onPanelPointerDown}
    >
      {@render menu()}
    </div>
  {/if}
</div>

<style>
  .menu-root {
    position: relative;
  }
  .menu-trigger {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    border: 1px solid var(--border-frost-strong);
    background: var(--surface-input-overlay);
    padding: 6px 12px;
    font-size: var(--type-md);
    font-weight: 500;
    letter-spacing: 0.3px;
    color: var(--ink);
    border-radius: var(--control-radius);
    line-height: 1.2;
    font-family: inherit;
    cursor: pointer;
  }
  .menu-trigger:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .menu-trigger.open,
  .menu-trigger:hover:not(:disabled) {
    background: var(--hover-accent-row);
    border-color: var(--border-accent);
  }
  .menu-trigger.compact {
    padding: 3px 8px;
    font-size: var(--type-sm);
    letter-spacing: 0.2px;
  }
  .caret {
    font-size: var(--type-caption);
    opacity: 0.75;
  }
  .menu-panel {
    position: fixed;
    min-width: 200px;
    padding: 4px 0;
    z-index: 5000;
  }
  :global(.menu-item) {
    display: block;
    width: 100%;
    text-align: left;
    border: none;
    background: none;
    padding: 7px 14px;
    font-size: var(--type-md);
    color: var(--ink);
    font-family: inherit;
    cursor: pointer;
  }
  :global(.menu-item:hover:not(:disabled)) {
    background: var(--surface-accent-muted);
  }
  :global(.menu-item:disabled) {
    opacity: 0.45;
    cursor: not-allowed;
  }
  :global(.menu-item.danger) {
    color: var(--status-error);
  }
  :global(.menu-item.danger:hover:not(:disabled)) {
    background: var(--status-error-hover);
  }
  :global(.menu-sep) {
    height: 1px;
    margin: 4px 0;
    background: var(--border-frost-medium);
  }
  :global(.menu-block) {
    padding: 8px 14px 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  :global(.menu-kbd) {
    float: right;
    opacity: 0.55;
    font-size: var(--type-sm);
  }
</style>
