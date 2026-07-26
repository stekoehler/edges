<script lang="ts">
  import { focusFirstIn, focusTrap } from '../../studio/focusTrapAction'
  import { portal } from '../../studio/portalAction'
  import { reloadApp, returnToLibraryHard } from '../../studio/appErrorState'

  interface Props {
    message?: string
    onRetry?: () => void
  }

  let { message = 'Something went wrong. Your program file on disk was not changed.', onRetry }: Props = $props()

  let dialogEl = $state<HTMLDivElement | undefined>()

  $effect(() => {
    if (!dialogEl) return
    const id = requestAnimationFrame(() => focusFirstIn(dialogEl!))
    return () => cancelAnimationFrame(id)
  })

  function onReload() {
    if (onRetry) onRetry()
    else reloadApp()
  }
</script>

<div class="error-stage" use:portal>
  <div
    bind:this={dialogEl}
    class="dialog overlay-shell material-shell-overlay"
    data-surface="overlay"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="app-error-title"
    tabindex="-1"
    use:focusTrap
  >
    <h2 id="app-error-title">EDGES hit a problem</h2>
    <p class="message">{message}</p>
    <div class="actions">
      <button type="button" class="btn-affirm" onclick={onReload}>Reload page</button>
      <button type="button" class="inline-btn" onclick={returnToLibraryHard}>Return to library</button>
    </div>
  </div>
</div>

<style>
  .error-stage {
    position: fixed;
    inset: 0;
    z-index: 10000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-4);
    background: color-mix(in oklch, var(--ice) 72%, transparent);
  }
  .dialog {
    max-width: 28rem;
    width: 100%;
    padding: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  h2 {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 600;
    color: var(--status-error);
  }
  .message {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.45;
    color: var(--text-secondary);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    justify-content: flex-end;
    margin-top: var(--space-1);
  }
</style>
