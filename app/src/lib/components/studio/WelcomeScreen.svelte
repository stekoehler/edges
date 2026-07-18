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
    font-size: 22px;
    margin: 0;
  }
  p {
    margin: 0;
    font-size: 13px;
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
    border: 1px solid rgba(185, 215, 234, 0.65);
    padding: 10px 20px;
    font-size: 12px;
    font-family: inherit;
    cursor: pointer;
    border-radius: 0;
  }
  .primary {
    background: rgba(118, 159, 205, 0.28);
    border-color: rgba(118, 159, 205, 0.85);
    color: var(--ink);
    font-weight: 600;
  }
  .secondary {
    background: rgba(255, 255, 255, 0.45);
    color: var(--ink);
  }
  .primary:hover,
  .secondary:hover {
    background: rgba(118, 159, 205, 0.18);
  }
  .sample-link {
    margin-top: 8px;
    border: none;
    background: none;
    font-size: 11px;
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
