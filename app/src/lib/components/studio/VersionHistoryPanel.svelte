<script lang="ts">
  import { documentStorage } from '../../document/storage/browser'
  import {
    durabilityAt,
    durabilityHint,
    durabilityStatus,
    formatVersionWhen,
  } from '../../studio/documentAutosave'
  import { program, restoreProgramVersion } from '../../store'
  import type { DurabilityState } from '../../document/storage/durability'
  import type { ProgramVersionEntry } from '../../document/storage/types'

  interface Props {
    open?: boolean
    onClose?: () => void
  }

  let { open = false, onClose }: Props = $props()

  let versions = $state<ProgramVersionEntry[]>([])
  let loading = $state(false)
  let savedAt = $state<number | null>(null)
  let durabilityState = $state<DurabilityState>('idle')
  let restoreError = $state<string | null>(null)
  let fetchGen = 0

  $effect(() => {
    const unsubAt = durabilityAt.subscribe((v: number | null) => {
      savedAt = v
    })
    const unsubSt = durabilityStatus.subscribe((v: DurabilityState) => {
      durabilityState = v
    })
    return () => {
      unsubAt()
      unsubSt()
    }
  })

  async function refreshVersions() {
    const gen = ++fetchGen
    loading = true
    const documentId = $program?.documentId
    const rows = await documentStorage.listProgramVersions(documentId)
    if (gen !== fetchGen) return
    versions = rows
    loading = false
  }

  $effect(() => {
    if (!open) return
    restoreError = null
    void refreshVersions()
  })

  $effect(() => {
    if (!open || durabilityState !== 'file_saved') return
    void refreshVersions()
  })

  async function restore(id: number) {
    restoreError = null
    const documentId = $program?.documentId
    const doc = await documentStorage.loadProgramVersion(id, documentId)
    if (!doc) {
      restoreError = 'Could not load that version.'
      return
    }
    await restoreProgramVersion(doc)
    onClose?.()
  }
</script>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="backdrop" onclick={onClose} role="presentation"></div>
  <div class="panel overlay-shell material-shell-overlay" data-surface="overlay" role="dialog" aria-label="Version history">
    <header>
      <div>
        <h2>Version history</h2>
        <p class="sub">
          {#if durabilityState === 'file_saving' || durabilityState === 'cache_saving'}
            Saving…
          {:else}
            {@const hint = durabilityHint(durabilityState, savedAt, formatVersionWhen)}
            {hint ?? 'Versions are stored on this device for recovery'}
          {/if}
        </p>
      </div>
      <button type="button" class="close" onclick={onClose} aria-label="Close">×</button>
    </header>
    <div class="list">
      {#if loading}
        <p class="empty">Loading…</p>
      {:else if restoreError}
        <p class="empty warn">{restoreError}</p>
      {:else if versions.length === 0}
        <p class="empty">No earlier versions yet — keep editing and they'll appear here.</p>
      {:else}
        {#each versions as v (v.id)}
          <div class="row">
            <div class="meta">
              <span class="label">{v.label}</span>
              <span class="when data">{formatVersionWhen(v.savedAt)}</span>
              {#if v.title}
                <span class="title">{v.title}</span>
              {/if}
            </div>
            <button type="button" class="restore" onclick={() => restore(v.id)}>Restore</button>
          </div>
        {/each}
      {/if}
    </div>
    <p class="foot">Browser recovery and version history are not your file on disk. Share .edges when you want a copy to send.</p>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: var(--surface-ink-muted);
    z-index: 200;
  }
  .panel {
    position: fixed;
    top: 48px;
    right: 16px;
    width: min(360px, calc(100vw - 32px));
    max-height: min(480px, calc(100vh - 80px));
    display: flex;
    flex-direction: column;
    z-index: 201;
    overflow: hidden;
  }
  header {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 14px 10px;
    border-bottom: 1px solid var(--border-frost-medium);
  }
  h2 {
    margin: 0;
    font-size: var(--type-base);
    font-weight: 600;
    color: var(--ink);
  }
  .sub {
    margin: 4px 0 0;
    font-size: var(--type-sm);
    color: var(--edge);
  }
  .close {
    border: none;
    background: transparent;
    font-size: calc(20px * var(--ui-scale));
    line-height: 1;
    color: var(--edge);
    cursor: pointer;
    padding: 0 4px;
  }
  .list {
    flex: 1;
    overflow: auto;
    padding: 8px 0;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 14px;
    border-bottom: 1px solid var(--border-frost-light);
  }
  .row:hover {
    background: var(--surface-accent-row);
  }
  .meta {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .label {
    font-size: var(--type-md);
    font-weight: 600;
    color: var(--ink);
  }
  .when {
    font-size: var(--type-caption);
    color: var(--edge);
  }
  .title {
    font-size: var(--type-caption);
    color: var(--edge);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .restore {
    flex: 0 0 auto;
    padding: 4px 10px;
    font-size: var(--type-sm);
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    background: var(--surface-input-muted);
    cursor: pointer;
  }
  .restore:hover {
    background: var(--hover-accent);
  }
  .empty {
    padding: 20px 14px;
    font-size: var(--type-md);
    color: var(--edge);
    margin: 0;
  }
  .empty.warn {
    color: var(--warn);
  }
  .foot {
    margin: 0;
    padding: 10px 14px 12px;
    font-size: var(--type-caption);
    color: var(--edge);
    line-height: 1.4;
    border-top: 1px solid var(--border-frost-subtle);
  }
</style>
