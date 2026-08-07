<script lang="ts">
  /**
   * The one deliberate action of the receive flow.
   *
   * A bar rather than a modal, on purpose: she has to be able to look at the program while
   * deciding whether to keep it. A dialog here would put the commitment back in front of the value,
   * which is the exact thing this flow exists to undo.
   */

  interface Props {
    fileName: string
    /** Switches the label — "my library" means nothing to someone who has none yet. */
    hasLibrary: boolean
    /** False on Safari/Firefox, where keeping means a download and nothing stays bound. */
    canBindFile: boolean
    busy: boolean
    onKeep: () => void
    onDismiss: () => void
  }

  let { fileName, hasLibrary, canBindFile, busy, onKeep, onDismiss }: Props = $props()

  const actionLabel = $derived(hasLibrary ? 'Add to my library' : 'Keep this program')
  const lead = $derived(
    canBindFile
      ? 'This program is open but not saved anywhere yet.'
      : 'This program is open but not saved anywhere yet. Your browser cannot save straight to a folder, so keeping it will download the file.',
  )
</script>

<div class="receive-bar overlay-shell material-shell-overlay" data-surface="overlay" role="status">
  <div class="copy">
    <p class="lead">{lead}</p>
    <p class="file-name data">{fileName}</p>
  </div>
  <div class="actions">
    <button type="button" class="btn-secondary" onclick={onDismiss} disabled={busy}>
      Not now
    </button>
    <button type="button" class="btn-affirm" onclick={onKeep} disabled={busy}>
      {busy ? 'Saving…' : actionLabel}
    </button>
  </div>
</div>

<style>
  /* Absolute inside `.studio-root`, which begins below the top bar — so this never lands on top
     of the program title and controls the way a viewport-fixed bar does. */
  .receive-bar {
    position: absolute;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 1200;
    display: flex;
    align-items: center;
    gap: 16px;
    max-width: min(38rem, calc(100vw - 24px));
    padding: 10px 12px;
    border-radius: var(--window-radius, 12px);
    box-shadow: var(--shadow-overlay, 0 12px 40px rgba(0, 0, 0, 0.18));
  }

  .copy {
    min-width: 0;
  }

  .lead {
    margin: 0;
    font-size: var(--type-md);
    line-height: 1.4;
    color: var(--edge);
  }

  .file-name {
    margin: 2px 0 0;
    font-size: var(--type-md);
    color: var(--ink);
    overflow-wrap: anywhere;
  }

  .actions {
    display: flex;
    flex-shrink: 0;
    gap: 8px;
  }

  .actions button {
    min-height: var(--control-height-button);
    padding: var(--control-padding-y) 10px;
    font-size: var(--type-sm);
    cursor: pointer;
  }

  .actions button:disabled {
    cursor: default;
    opacity: 0.6;
  }

  @media (max-width: 40rem) {
    .receive-bar {
      flex-direction: column;
      align-items: stretch;
      gap: 10px;
    }
  }
</style>
