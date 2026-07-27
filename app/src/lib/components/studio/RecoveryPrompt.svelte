<script lang="ts">
  import type { RecoveryProgramSummary } from '../../document/storage/types'
  import { formatVersionWhen } from '../../studio/documentAutosave'
  import { focusFirstIn, focusTrap } from '../../studio/focusTrapAction'
  import { portal } from '../../studio/portalAction'

  interface Props {
    programs: RecoveryProgramSummary[]
    onRestore: (documentId: string) => void
    onDismiss: () => void
  }

  let { programs, onRestore, onDismiss }: Props = $props()

  let dialogEl = $state<HTMLDivElement | undefined>()

  $effect(() => {
    if (!dialogEl) return
    const id = requestAnimationFrame(() => focusFirstIn(dialogEl!))
    return () => cancelAnimationFrame(id)
  })

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onDismiss()
    }
  }
</script>

<div class="recovery-stage studio-field" use:portal>
  <div
    bind:this={dialogEl}
    class="dialog overlay-shell material-shell-overlay"
    data-surface="overlay"
    role="dialog"
    aria-modal="true"
    aria-labelledby="recovery-title"
    tabindex="-1"
    use:focusTrap
    onkeydown={onKeydown}
  >
    <h2 id="recovery-title">Recover unsaved work?</h2>
    <p class="lead">
      EDGES found program edits stored in this browser only. Choose one to open, or start fresh.
      Browser recovery is not the same as your file on disk.
    </p>
    <ul class="list">
      {#each programs as row (row.documentId)}
        <li>
          <button type="button" class="row-btn" onclick={() => onRestore(row.documentId)}>
            <span class="title">{row.title ?? 'Untitled program'}</span>
            <span class="meta data">
              {formatVersionWhen(row.savedAt)}
              {#if row.dirty}
                · unsaved changes
              {/if}
            </span>
          </button>
        </li>
      {/each}
    </ul>
    <footer class="actions">
      <button type="button" class="btn-secondary" onclick={onDismiss}>Start fresh</button>
    </footer>
  </div>
</div>

<style>
  .recovery-stage {
    position: fixed;
    inset: 0;
    z-index: 1300;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }

  .recovery-stage::before {
    content: '';
    position: absolute;
    inset: 0;
    background: color-mix(in oklch, var(--ice) 42%, transparent);
    pointer-events: none;
  }

  .dialog {
    position: relative;
    z-index: 1;
    width: min(28rem, 100%);
    max-height: min(80vh, 520px);
    display: flex;
    flex-direction: column;
    padding: 16px;
    border-radius: var(--window-radius, 12px);
    box-shadow: var(--shadow-overlay, 0 12px 40px rgba(0, 0, 0, 0.18));
  }

  h2 {
    margin: 0 0 8px;
    font-size: var(--type-base);
    font-weight: 600;
  }

  .lead {
    margin: 0 0 12px;
    font-size: var(--type-md);
    line-height: 1.45;
    color: var(--edge);
  }

  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    overflow: auto;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .row-btn {
    width: 100%;
    text-align: left;
    border: 1px solid var(--border-frost);
    background: var(--surface-input-overlay);
    border-radius: var(--control-radius);
    padding: 10px 12px;
    cursor: pointer;
    font: inherit;
    color: var(--ink);
  }

  .row-btn:hover {
    background: var(--hover-accent-row);
  }

  .title {
    display: block;
    font-size: var(--type-md-plus);
    font-weight: 600;
  }

  .meta {
    display: block;
    margin-top: 2px;
    font-size: var(--type-sm);
    color: var(--edge);
  }

  .actions {
    margin-top: 12px;
    display: flex;
    justify-content: flex-end;
  }

  .actions :global(button) {
    min-height: var(--control-height-button);
    padding: var(--control-padding-y) 10px;
    font-size: var(--type-sm);
    cursor: pointer;
  }
</style>
