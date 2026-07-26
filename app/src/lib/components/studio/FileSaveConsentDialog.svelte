<script lang="ts">
  import type { FileWriteConsent } from '../../document/fileAccessConsent'
  import { focusFirstIn, focusTrap } from '../../studio/focusTrapAction'
  import { portal } from '../../studio/portalAction'

  interface Props {
    consent: FileWriteConsent
    onAllow: () => void
    onSkip: () => void
  }

  let { consent, onAllow, onSkip }: Props = $props()

  let dialogEl = $state<HTMLDivElement | undefined>()

  const title =
    consent.mode === 'relocate'
      ? "Can't find your file"
      : consent.mode === 'reauthorize'
        ? 'Re-authorize file saving'
        : 'Save to this file automatically?'

  const lead =
    consent.mode === 'relocate'
      ? `EDGES can't update ${consent.fileName} — it may have been moved or deleted. Choose the file again to resume saving. Your recovery copy in the browser is safe.`
      : consent.mode === 'reauthorize'
        ? `EDGES needs permission to update ${consent.fileName} on your computer. Your recovery copy in the browser is not the durable file.`
        : `EDGES can update ${consent.fileName} on your computer as you work. Choose below — you can still edit without linking the file.`

  const allowLabel = consent.mode === 'relocate' ? 'Choose file…' : 'Save to this file'
  const skipLabel =
    consent.mode === 'open' ? 'Open without file saving' : 'Not now'

  $effect(() => {
    if (!dialogEl) return
    const id = requestAnimationFrame(() => focusFirstIn(dialogEl!))
    return () => cancelAnimationFrame(id)
  })

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onSkip()
    }
  }
</script>

<div class="consent-stage" use:portal>
  <div
    bind:this={dialogEl}
    class="dialog overlay-shell material-shell-overlay"
    data-surface="overlay"
    role="dialog"
    aria-modal="true"
    aria-labelledby="file-consent-title"
    tabindex="-1"
    use:focusTrap
    onkeydown={onKeydown}
  >
    <h2 id="file-consent-title">{title}</h2>
    <p class="lead">{lead}</p>
    <p class="file-name data">{consent.fileName}</p>
    <footer class="actions">
      <button type="button" class="btn-secondary" onclick={onSkip}>{skipLabel}</button>
      <button type="button" class="btn-affirm" onclick={onAllow}>{allowLabel}</button>
    </footer>
  </div>
</div>

<style>
  .consent-stage {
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

  .actions :global(button) {
    min-height: var(--control-height-button);
    padding: var(--control-padding-y) 10px;
    font-size: var(--type-sm);
    cursor: pointer;
  }
</style>
