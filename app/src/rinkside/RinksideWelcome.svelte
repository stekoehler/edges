<script lang="ts">
  interface Props {
    loadBusy?: boolean
    onOpenProgram?: () => void
    onOpenSample?: () => void
  }

  let { loadBusy = false, onOpenProgram, onOpenSample }: Props = $props()
</script>

<section class="rinkside-welcome" aria-labelledby="rinkside-welcome-title">
  <h2 class="welcome-title" id="rinkside-welcome-title">Open a program</h2>
  <p class="welcome-lead">
    Programs are <span class="mono">.edges</span> files. Open one from your phone, or one another coach
    sent you.
  </p>
  <div class="welcome-actions">
    <button
      type="button"
      class="welcome-btn welcome-btn--primary"
      disabled={loadBusy}
      onclick={() => onOpenProgram?.()}
    >
      {loadBusy ? 'Opening…' : 'Open program…'}
    </button>
    <button
      type="button"
      class="welcome-btn welcome-btn--secondary"
      disabled={loadBusy}
      onclick={() => onOpenSample?.()}
    >
      Try sample program
    </button>
  </div>
</section>

<style>
  .rinkside-welcome {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: var(--space-4) var(--space-3) var(--space-6);
    text-align: center;
  }
  .welcome-title {
    margin: 0 0 var(--space-2);
    font-size: var(--type-lg);
    font-weight: 650;
    color: var(--ink);
    letter-spacing: 0.01em;
  }
  .welcome-lead {
    margin: 0 auto var(--space-4);
    max-width: 22rem;
    font-size: var(--type-sm);
    line-height: 1.5;
    color: var(--edge);
  }
  .mono {
    font-family: var(--font-data, inherit);
    font-size: 0.95em;
  }
  .welcome-actions {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    width: 100%;
    max-width: 18rem;
    margin: 0 auto;
  }
  .welcome-btn {
    min-height: var(--rinkside-row-min-height);
    padding: 0 var(--space-3);
    border-radius: var(--control-radius);
    font: inherit;
    font-size: var(--type-md);
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
  }
  .welcome-btn:disabled {
    opacity: 0.55;
    cursor: default;
  }
  .welcome-btn--primary {
    border: 1px solid color-mix(in oklab, var(--accent) 40%, var(--ink));
    background: color-mix(in oklab, var(--accent) 18%, var(--ice));
    color: var(--accent);
    box-shadow: 0 1px 0 color-mix(in oklab, var(--ice) 40%, transparent) inset;
  }
  .welcome-btn--secondary {
    border: 1px solid color-mix(in oklab, var(--ink) 14%, transparent);
    background: color-mix(in oklab, var(--ice-deep, var(--ice)) 88%, transparent);
    color: var(--ink);
    font-size: var(--type-sm);
    font-weight: 500;
  }
</style>
