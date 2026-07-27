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

<div class="error-stage studio-field" use:portal>
  <div
    bind:this={dialogEl}
    class="dialog overlay-shell material-shell-overlay glass-card"
    data-surface="overlay"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="app-error-title"
    tabindex="-1"
    use:focusTrap
  >
    <h2 id="app-error-title">EDGES hit a problem</h2>
    <p class="message">{message}</p>
    <footer class="actions">
      <button type="button" class="btn-secondary" onclick={returnToLibraryHard}>Return to library</button>
      <button type="button" class="btn-primary" onclick={onReload}>Reload page</button>
    </footer>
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
    background: color-mix(in oklch, var(--canvas-void, var(--ice)) 78%, transparent);
    backdrop-filter: blur(8px) saturate(1.04);
    -webkit-backdrop-filter: blur(8px) saturate(1.04);
  }
  .dialog {
    max-width: 28rem;
    width: 100%;
    padding: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    border-radius: var(--material-overlay-radius, var(--window-radius, 12px));
    box-shadow: var(--shadow-overlay, 0 12px 40px color-mix(in oklch, var(--ink) 14%, transparent));
  }
  h2 {
    margin: 0;
    font-size: var(--type-md-plus);
    font-weight: 600;
    color: var(--ink);
  }
  .message {
    margin: 0;
    font-size: var(--type-md);
    line-height: 1.45;
    color: var(--edge);
  }
  .actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 4px;
  }
  .btn-secondary,
  .btn-primary {
    min-height: var(--control-height-button);
    padding: var(--control-padding-y) 10px;
    font-size: var(--type-sm);
    font-family: inherit;
    cursor: pointer;
    border-radius: var(--control-radius);
  }
  .btn-secondary {
    border: 1px solid var(--border-frost-strong);
    background: var(--surface-input-overlay);
    color: var(--ink);
  }
  .btn-primary {
    border: 1px solid var(--active-accent-border);
    background: var(--surface-accent-emphasis);
    color: var(--ink);
    font-weight: 600;
  }
</style>
