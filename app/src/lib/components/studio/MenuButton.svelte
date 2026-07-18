<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    label: string
    disabled?: boolean
    compact?: boolean
    menu: Snippet
  }

  let { label, disabled = false, compact = false, menu }: Props = $props()

  let open = $state(false)
  let rootEl: HTMLDivElement | undefined = $state()

  function toggle() {
    if (disabled) return
    open = !open
  }

  function close() {
    open = false
  }

  function onDocClick(e: MouseEvent) {
    if (!open || !rootEl) return
    if (!rootEl.contains(e.target as Node)) close()
  }

  function onDocKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      e.stopPropagation()
      close()
    }
  }
</script>

<svelte:window onclick={onDocClick} onkeydown={onDocKey} />

<div class="menu-root" bind:this={rootEl}>
  <button
    type="button"
    class="menu-trigger"
    class:open
    class:compact
    {disabled}
    aria-haspopup="menu"
    aria-expanded={open}
    onclick={toggle}
  >
    {label}
    <span class="caret" aria-hidden="true">▾</span>
  </button>
  {#if open}
    <div class="menu-panel" role="menu">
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
    border: 1px solid rgba(185, 215, 234, 0.65);
    background: rgba(255, 255, 255, 0.45);
    padding: 6px 12px;
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.3px;
    color: var(--ink);
    border-radius: 0;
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
    background: rgba(118, 159, 205, 0.14);
    border-color: rgba(118, 159, 205, 0.65);
  }
  .menu-trigger.compact {
    padding: 3px 8px;
    font-size: 10px;
    letter-spacing: 0.2px;
  }
  .caret {
    font-size: 9px;
    opacity: 0.75;
  }
  .menu-panel {
    position: absolute;
    top: calc(100% + 4px);
    right: 0;
    min-width: 200px;
    padding: 4px 0;
    background: rgba(255, 255, 255, 0.96);
    border: 1px solid rgba(185, 215, 234, 0.75);
    box-shadow: 0 8px 24px rgba(40, 70, 100, 0.12);
    backdrop-filter: blur(12px);
    z-index: 200;
  }
  :global(.menu-item) {
    display: block;
    width: 100%;
    text-align: left;
    border: none;
    background: none;
    padding: 7px 14px;
    font-size: 11px;
    color: var(--ink);
    font-family: inherit;
    cursor: pointer;
  }
  :global(.menu-item:hover:not(:disabled)) {
    background: rgba(118, 159, 205, 0.12);
  }
  :global(.menu-item:disabled) {
    opacity: 0.45;
    cursor: not-allowed;
  }
  :global(.menu-sep) {
    height: 1px;
    margin: 4px 0;
    background: rgba(185, 215, 234, 0.45);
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
    font-size: 10px;
  }
</style>
