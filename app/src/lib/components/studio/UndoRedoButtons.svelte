<script lang="ts">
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
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
        <path
          fill="currentColor"
          d="M11.5 3.5a5 5 0 0 0-7.07 0l-.93.93V3a.5.5 0 0 0-1 0v3.5a.5.5 0 0 0 .5.5H6a.5.5 0 0 0 0-1H4.71l.93-.93a4 4 0 1 1 5.66 5.66.5.5 0 0 0 .7.7 5 5 0 0 0 0-7.07z"
        />
      </svg>
    </button>
    <button
      type="button"
      class="icon-btn"
      disabled={!redoOk}
      onclick={onRedo}
      title="Redo (⌘⇧Z)"
      aria-label="Redo"
    >
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
        <path
          fill="currentColor"
          d="M4.5 3.5a5 5 0 0 1 7.07 0l.93.93V3a.5.5 0 0 1 1 0v3.5a.5.5 0 0 1-.5.5H10a.5.5 0 0 1 0-1h1.29l-.93-.93a4 4 0 1 0-5.66 5.66.5.5 0 1 1-.7.7 5 5 0 0 1 0-7.07z"
        />
      </svg>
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
    color: var(--ink);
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
