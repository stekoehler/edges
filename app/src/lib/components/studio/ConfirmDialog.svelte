<script lang="ts">
  import { focusFirstIn, focusTrap } from '../../studio/focusTrapAction'

  interface Props {
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    cancelLabel?: string
    /** Destructive actions use error-outline confirm button. */
    danger?: boolean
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
  <div class="confirm-stage">
    <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
    <div class="backdrop" onclick={onCancel} role="presentation"></div>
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
      <footer class="actions">
        <button type="button" class="btn-secondary" onclick={onCancel}>{cancelLabel}</button>
        <button
          type="button"
          class={danger ? 'btn-error-outline' : 'btn-affirm'}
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
    z-index: 1200;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }

  .backdrop {
    position: absolute;
    inset: 0;
    background: var(--surface-scrim, rgba(0, 0, 0, 0.35));
    backdrop-filter: blur(2px);
  }

  .dialog {
    position: relative;
    width: min(22rem, 100%);
    padding: 14px 16px 12px;
    border-radius: var(--window-radius, 12px);
    box-shadow: var(--shadow-overlay, 0 12px 40px rgba(0, 0, 0, 0.18));
  }

  .title {
    margin: 0 0 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--ink);
  }

  .message {
    margin: 0 0 14px;
    font-size: 11px;
    line-height: 1.45;
    color: var(--edge);
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
</style>
