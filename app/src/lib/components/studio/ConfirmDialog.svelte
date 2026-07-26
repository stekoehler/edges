<script lang="ts">
  import type { Snippet } from 'svelte'
  import { focusFirstIn, focusTrap } from '../../studio/focusTrapAction'
  import { portal } from '../../studio/portalAction'

  interface Props {
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    cancelLabel?: string
    /** Destructive actions use error-outline confirm button. */
    danger?: boolean
    /** Optional row between message and actions (e.g. discard-history toggle). */
    extra?: Snippet
    onConfirm: () => void
    onCancel: () => void
  }

  let {
    open,
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    danger = false,
    extra,
    onConfirm,
    onCancel,
  }: Props = $props()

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
  <!-- Portal escapes Settings overflow; no scrim — Settings backdrop is enough. -->
  <div class="confirm-stage" use:portal>
    <div
      bind:this={dialogEl}
      class="dialog overlay-shell material-shell-overlay"
      data-surface="overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
      tabindex="-1"
      use:focusTrap
      onkeydown={onKeydown}
    >
      <h3 id="confirm-dialog-title" class="title">{title}</h3>
      <p id="confirm-dialog-message" class="message">{message}</p>
      {#if extra}
        <div class="extra">
          {@render extra()}
        </div>
      {/if}
      <footer class="actions">
        <button type="button" class="btn-secondary confirm-btn" onclick={onCancel}>{cancelLabel}</button>
        <button
          type="button"
          class="confirm-btn {danger ? 'btn-error-outline' : 'btn-affirm'}"
          onclick={onConfirm}
        >
          {confirmLabel}
        </button>
      </footer>
    </div>
  </div>
{/if}

<style>
  .confirm-stage {
    position: fixed;
    inset: 0;
    z-index: 1400;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    pointer-events: none;
  }

  .dialog {
    position: relative;
    width: min(22rem, 100%);
    padding: 14px 16px 12px;
    border-radius: var(--window-radius, 12px);
    box-shadow: var(--shadow-overlay, 0 12px 40px rgba(0, 0, 0, 0.18));
    pointer-events: auto;
  }

  .title {
    margin: 0 0 8px;
    font-size: var(--type-md-plus);
    font-weight: 600;
    color: var(--ink);
  }

  .message {
    margin: 0 0 14px;
    font-size: var(--type-md);
    line-height: 1.45;
    color: var(--edge);
  }

  .extra {
    margin: 0 0 14px;
  }

  .actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
  }

  .actions :global(.confirm-btn) {
    align-self: auto;
    min-height: var(--control-height-button);
    padding: var(--control-padding-y) 10px;
    font-size: var(--type-sm);
    cursor: pointer;
  }
</style>
