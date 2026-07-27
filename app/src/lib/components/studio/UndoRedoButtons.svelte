<script lang="ts">
  import MaterialSymbol from './MaterialSymbol.svelte'

  interface Props {
    undoOk: boolean
    redoOk: boolean
    onUndo: () => void
    onRedo: () => void
    /** When true, render as menu rows instead of toolbar buttons. */
    asMenuItems?: boolean
  }

  let { undoOk, redoOk, onUndo, onRedo, asMenuItems = false }: Props = $props()
</script>

{#if asMenuItems}
  <button type="button" class="menu-item" disabled={!undoOk} onclick={onUndo}>
    Undo <span class="menu-kbd">⌘Z</span>
  </button>
  <button type="button" class="menu-item" disabled={!redoOk} onclick={onRedo}>
    Redo <span class="menu-kbd">⌘⇧Z</span>
  </button>
{:else}
  <div class="undo-redo">
    <button
      type="button"
      class="icon-btn"
      disabled={!undoOk}
      onclick={onUndo}
      title="Undo (⌘Z)"
      aria-label="Undo"
    >
      <MaterialSymbol name="undo" size={16} />
    </button>
    <button
      type="button"
      class="icon-btn"
      disabled={!redoOk}
      onclick={onRedo}
      title="Redo (⌘⇧Z)"
      aria-label="Redo"
    >
      <MaterialSymbol name="redo" size={16} />
    </button>
  </div>
{/if}

<style>
  .undo-redo {
    display: inline-flex;
    gap: 2px;
  }
  .icon-btn {
    width: var(--control-height-button);
    height: var(--control-height-button);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--border-frost);
    background: var(--surface-control-bg);
    color: var(--text);
    border-radius: var(--control-radius);
    font-family: inherit;
    cursor: pointer;
    padding: 0;
  }
  .icon-btn:hover:not(:disabled) {
    background: var(--hover-accent-row);
    border-color: var(--border-accent);
    color: var(--accent);
  }
  .icon-btn:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
</style>
