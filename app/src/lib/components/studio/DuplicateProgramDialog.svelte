<script lang="ts">
  /**
   * "You already have this program."
   *
   * A dialog rather than a bar, because unlike the Keep action this is a genuine question with a
   * destructive option in it. Replacing overwrites a file she may have edited, so it is never the
   * default and never silent (E7).
   */

  import type { ExistingProgram } from '../../document/library/keepProgram'
  import { focusFirstIn, focusTrap } from '../../studio/focusTrapAction'
  import { portal } from '../../studio/portalAction'

  interface Props {
    existing: ExistingProgram
    onReplace: () => void
    onKeepBoth: () => void
    onCancel: () => void
  }

  let { existing, onReplace, onKeepBoth, onCancel }: Props = $props()

  let dialogEl = $state<HTMLDivElement | undefined>()

  const label = $derived(existing.title?.trim() || existing.displayName)

  const when = $derived.by(() => {
    if (!existing.lastModifiedAt) return null
    return new Date(existing.lastModifiedAt).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  })

  $effect(() => {
    if (!dialogEl) return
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

<div class="duplicate-stage" use:portal>
  <div
    bind:this={dialogEl}
    class="dialog overlay-shell material-shell-overlay"
    data-surface="overlay"
    role="dialog"
    aria-modal="true"
    aria-labelledby="duplicate-title"
    tabindex="-1"
    use:focusTrap
    onkeydown={onKeydown}
  >
    <h2 id="duplicate-title">You already have this program</h2>
    <p class="lead">
      {label} is already in your library{when ? `, last saved ${when}` : ''}. Replacing it
      overwrites the copy on your computer, including any changes you made to it.
    </p>
    <p class="file-name data">{existing.displayName}</p>
    <footer class="actions">
      <button type="button" class="btn-secondary" onclick={onCancel}>Cancel</button>
      <button type="button" class="btn-secondary" onclick={onReplace}>Replace mine</button>
      <button type="button" class="btn-affirm" onclick={onKeepBoth}>Keep both</button>
    </footer>
  </div>
</div>

<style>
  .duplicate-stage {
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
    width: min(28rem, 100%);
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
    margin: 0 0 10px;
    font-size: var(--type-md);
    line-height: 1.45;
    color: var(--edge);
  }

  .file-name {
    margin: 0 0 14px;
    font-size: var(--type-md);
    color: var(--ink);
    word-break: break-all;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  .actions button {
    min-height: var(--control-height-button);
    padding: var(--control-padding-y) 10px;
    font-size: var(--type-sm);
    cursor: pointer;
  }
</style>
