<script lang="ts">
  import { focusFirstIn, focusTrap } from '../../studio/focusTrapAction'
  import { portal } from '../../studio/portalAction'

  interface Props {
    open: boolean
    suggestedFileName: string
    onConfirm: () => void
    onCancel: () => void
  }

  let { open, suggestedFileName, onConfirm, onCancel }: Props = $props()

  let dialogEl = $state<HTMLDivElement | undefined>()

  $effect(() => {
    if (!open || !dialogEl) return
    const id = requestAnimationFrame(() => focusFirstIn(dialogEl!))
    return () => cancelAnimationFrame(id)
  })

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onCancel()
    }
  }
</script>

{#if open}
  <div class="new-program-stage" use:portal>
    <div
      bind:this={dialogEl}
      class="dialog overlay-shell material-shell-overlay"
      data-surface="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-program-title"
      tabindex="-1"
      use:focusTrap
      onkeydown={onKeydown}
    >
      <h2 id="new-program-title">New program</h2>
      <p class="lead">
        EDGES will create a blank program and ask where to save it on your computer. Your work is
        stored in the `.edges` file you choose.
      </p>
      <p class="file-name data">{suggestedFileName}</p>
      <footer class="actions">
        <button type="button" class="btn-secondary" onclick={onCancel}>Cancel</button>
        <button type="button" class="btn-affirm" onclick={onConfirm}>Choose save location…</button>
      </footer>
    </div>
  </div>
{/if}

<style>
  .new-program-stage {
    position: fixed;
    inset: 0;
    z-index: 1350;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: var(--surface-ink-muted);
  }

  .dialog {
    width: min(26rem, 100%);
    padding: 16px;
    border-radius: var(--window-radius, 12px);
    box-shadow: var(--shadow-overlay, 0 12px 40px rgba(0, 0, 0, 0.18));
  }

  h2 {
    margin: 0 0 8px;
    font-size: var(--type-base);
    font-weight: 600;
    color: var(--text);
  }

  .lead {
    margin: 0 0 10px;
    font-size: var(--type-md);
    line-height: 1.45;
    color: var(--edge);
  }

  .file-name {
    margin: 0 0 14px;
    font-size: var(--type-md);
    color: var(--text);
    word-break: break-all;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  .actions :global(button) {
    min-height: var(--control-height-button);
    padding: var(--control-padding-y) 10px;
    font-size: var(--type-sm);
    cursor: pointer;
  }
</style>
