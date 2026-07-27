<script lang="ts">
  import { onMount } from 'svelte'
  import { formatTransportTime } from '../src/lib/studio/transportTime'
  import { loadEdgesFile, loadSampleProgram } from '../src/rinkside/loadDevProgram'
  import {
    createRinksideProjection,
    type RinksideProjectionSnapshot,
  } from '../src/rinkside/projection'

  let snapshot = $state<RinksideProjectionSnapshot | null>(null)
  let loadBusy = $state(false)
  let loadError = $state<string | null>(null)
  let fileInput: HTMLInputElement | undefined = $state()

  const projection = createRinksideProjection()

  onMount(() => projection.subscribe((value) => {
    snapshot = value
  }))

  async function onOpenSample() {
    loadBusy = true
    loadError = null
    try {
      await loadSampleProgram()
    } catch (err) {
      loadError = err instanceof Error ? err.message : 'Failed to load sample program'
    } finally {
      loadBusy = false
    }
  }

  function onOpenFileClick() {
    fileInput?.click()
  }

  async function onFileSelected(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    loadBusy = true
    loadError = null
    try {
      await loadEdgesFile(file)
    } catch (err) {
      loadError = err instanceof Error ? err.message : 'Failed to open file'
    } finally {
      loadBusy = false
    }
  }

  const notesExcerpt = $derived(
    snapshot?.notes
      ? snapshot.notes.length > 120
        ? `${snapshot.notes.slice(0, 120)}…`
        : snapshot.notes
      : '—',
  )
</script>

<main class="rinkside-shell">
  <h1>Rinkside</h1>
  <p class="lead">Read-only projection plumbing (RS-1)</p>

  <div class="actions">
    <button type="button" disabled={loadBusy} onclick={onOpenSample}>
      {loadBusy ? 'Loading…' : 'Open sample'}
    </button>
    <button type="button" disabled={loadBusy} onclick={onOpenFileClick}>Open file…</button>
    <input
      bind:this={fileInput}
      type="file"
      accept=".edges,application/zip"
      hidden
      onchange={onFileSelected}
    />
  </div>

  {#if loadError}
    <p class="error">{loadError}</p>
  {/if}

  {#if snapshot?.doc}
    <dl class="readout">
      <div><dt>Title</dt><dd>{snapshot.title}</dd></div>
      <div><dt>Events</dt><dd>{snapshot.eventCount}</dd></div>
      <div><dt>Chapters</dt><dd>{snapshot.chapterCount}</dd></div>
      <div><dt>Map paths</dt><dd>{snapshot.mapPaths.length}</dd></div>
      <div><dt>Notes</dt><dd>{notesExcerpt}</dd></div>
      <div><dt>Playhead</dt><dd>{formatTransportTime(snapshot.playheadSec)}</dd></div>
      <div><dt>Active element</dt><dd>{snapshot.activeEventLabel}</dd></div>
    </dl>
  {:else}
    <p class="hint">Load a program to verify reactive read projections.</p>
  {/if}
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
  .actions {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
    justify-content: center;
  }
  button {
    font: inherit;
    padding: 0.5rem 0.85rem;
    border-radius: 12px;
    border: 1px solid color-mix(in oklab, var(--text-secondary, #5c5c62) 35%, transparent);
    background: white;
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .error {
    margin: 0;
    color: #b42318;
    font-size: 0.9rem;
  }
  .hint {
    margin: 0;
    color: var(--text-secondary, #5c5c62);
    font-size: 0.9rem;
  }
  .readout {
    margin: 0.5rem 0 0;
    display: grid;
    gap: 0.35rem;
    text-align: left;
    font-size: 0.9rem;
  }
  .readout div {
    display: grid;
    grid-template-columns: 7rem 1fr;
    gap: 0.5rem;
  }
  dt {
    margin: 0;
    color: var(--text-secondary, #5c5c62);
  }
  dd {
    margin: 0;
    font-weight: 600;
  }
</style>
