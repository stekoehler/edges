<script lang="ts">
  import { getProgramTitle } from '../src/lib/document/read'
  import type { ProgramDocument } from '../src/lib/types'

  /** Placeholder program for RS-0 seam proof — replaced by real load in RS-1. */
  const placeholder: ProgramDocument = {
    formatVersion: '0.4',
    discipline: 'singles',
    rink: { widthM: 30, lengthM: 60 },
    music: { durationSec: 150 },
    events: [],
    meta: { title: 'Rinkside scaffold' },
  }

  const title = getProgramTitle(placeholder)
</script>

<main class="rinkside-shell">
  <h1>Rinkside</h1>
  <p class="lead">Coming soon — glanceable boards surface.</p>
  <p class="seam-proof">Read seam: <strong>{title}</strong></p>
</main>

<style>
  :global(body) {
    margin: 0;
    font-family: 'Nunito Sans', system-ui, sans-serif;
    background: var(--ice, #f4f8fb);
    color: var(--text-primary, #1a1a1c);
  }
  .rinkside-shell {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 1.5rem;
    text-align: center;
  }
  h1 {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 600;
  }
  .lead {
    margin: 0;
    color: var(--text-secondary, #5c5c62);
  }
  .seam-proof {
    margin: 0;
    font-size: 0.85rem;
    color: var(--text-secondary, #5c5c62);
  }
</style>
