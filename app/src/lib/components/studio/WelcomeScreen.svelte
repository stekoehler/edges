<script lang="ts">
  interface Props {
    onNewProgram: () => void
    onOpen: () => void
    onOpenSample: () => void
    sampleBusy?: boolean
  }

  let { onNewProgram, onOpen, onOpenSample, sampleBusy = false }: Props = $props()
</script>

<div class="welcome">
  <h1>EDGES</h1>
  <p>Start a new program or open an existing package.</p>
  <div class="actions">
    <button type="button" class="primary" onclick={onNewProgram}>New program</button>
    <button type="button" class="secondary" onclick={onOpen}>Open .edges…</button>
  </div>
  <button type="button" class="sample-link" disabled={sampleBusy} onclick={onOpenSample}>
    {sampleBusy ? 'Loading sample…' : 'Open sample program'}
  </button>
</div>

<style>
  .welcome {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 48px 24px;
    text-align: center;
  }
  h1 {
    font-weight: 500;
    letter-spacing: 3px;
    font-size: var(--type-display);
    margin: 0;
  }
  p {
    margin: 0;
    font-size: var(--type-base);
    color: var(--edge);
    max-width: 360px;
  }
  .actions {
    display: flex;
    gap: 12px;
    margin-top: 8px;
    flex-wrap: wrap;
    justify-content: center;
  }
  .primary,
  .secondary {
    border: 1px solid var(--border-frost-strong);
    padding: 10px 20px;
    font-size: var(--type-md-plus);
    font-family: inherit;
    cursor: pointer;
    border-radius: var(--control-radius);
  }
  .primary {
    background: var(--surface-accent-emphasis);
    border-color: var(--active-accent-border);
    color: var(--ink);
    font-weight: 600;
  }
  .secondary {
    background: var(--surface-input-overlay);
    color: var(--ink);
  }
  .primary:hover,
  .secondary:hover {
    background: var(--hover-accent);
  }
  .sample-link {
    margin-top: 8px;
    border: none;
    background: none;
    font-size: var(--type-md);
    color: var(--accent);
    text-decoration: underline;
    cursor: pointer;
    font-family: inherit;
    padding: 4px;
  }
  .sample-link:disabled {
    opacity: 0.6;
    cursor: wait;
  }
</style>
