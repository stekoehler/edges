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
    border: 1px solid var(--border-frost-strong);
    background: var(--surface-input-overlay);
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
    background: var(--hover-accent-row);
    border-color: var(--border-accent);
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
    background: var(--surface-popover-strong);
    border: 1px solid var(--border-frost-popover);
    box-shadow: var(--shadow-menu-subtle);
    backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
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
    font-size: 10px;
  }
</style>
