<script lang="ts">
  import {
    autosaveAt,
    autosaveStatus,
    formatVersionWhen,
    listProgramVersions,
    loadProgramVersion,
  } from '../../studio/documentAutosave'
  import { restoreProgramVersion } from '../../store'
  import type { ProgramVersionEntry } from '../../studio/documentAutosave'

  interface Props {
    open?: boolean
    onClose?: () => void
  }

  let { open = false, onClose }: Props = $props()

  let versions = $state<ProgramVersionEntry[]>([])
  let loading = $state(false)
  let savedAt = $state<number | null>(null)
  let status = $state<'idle' | 'saving' | 'saved' | 'error'>('idle')
  let restoreError = $state<string | null>(null)
  let fetchGen = 0

  $effect(() => {
    const unsubAt = autosaveAt.subscribe((v: number | null) => {
      savedAt = v
    })
    const unsubSt = autosaveStatus.subscribe((v: 'idle' | 'saving' | 'saved' | 'error') => {
      status = v
    })
    return () => {
      unsubAt()
      unsubSt()
    }
  })

  async function refreshVersions() {
    const gen = ++fetchGen
    loading = true
    const rows = await listProgramVersions()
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
    if (!open || status !== 'saved') return
    void refreshVersions()
  })

  async function restore(id: number) {
    restoreError = null
    const doc = await loadProgramVersion(id)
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
  <div class="panel" role="dialog" aria-label="Version history">
    <header>
      <div>
        <h2>Version history</h2>
        <p class="sub">
          {#if status === 'saving'}
            Saving…
          {:else if savedAt}
            All changes saved · {formatVersionWhen(savedAt)}
          {:else}
            Edits save automatically on this device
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
    <p class="foot">Like Pages or Google Docs — no Save button. Share .edges when you want a copy to send.</p>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(46, 74, 99, 0.18);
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
    background: rgba(255, 255, 255, 0.97);
    border: 1px solid rgba(185, 215, 234, 0.65);
    border-radius: 10px;
    box-shadow: 0 16px 40px rgba(46, 74, 99, 0.18);
    z-index: 201;
    overflow: hidden;
  }
  header {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 14px 10px;
    border-bottom: 1px solid rgba(185, 215, 234, 0.45);
  }
  h2 {
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    color: var(--ink);
  }
  .sub {
    margin: 4px 0 0;
    font-size: 10px;
    color: var(--edge);
  }
  .close {
    border: none;
    background: transparent;
    font-size: 20px;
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
    border-bottom: 1px solid rgba(185, 215, 234, 0.25);
  }
  .row:hover {
    background: rgba(118, 159, 205, 0.08);
  }
  .meta {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .label {
    font-size: 11px;
    font-weight: 600;
    color: var(--ink);
  }
  .when {
    font-size: 9px;
    color: var(--edge);
  }
  .title {
    font-size: 9px;
    color: var(--edge);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .restore {
    flex: 0 0 auto;
    padding: 4px 10px;
    font-size: 10px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.5);
    cursor: pointer;
  }
  .restore:hover {
    background: rgba(118, 159, 205, 0.18);
  }
  .empty {
    padding: 20px 14px;
    font-size: 11px;
    color: var(--edge);
    margin: 0;
  }
  .empty.warn {
    color: var(--warn, #c45a00);
  }
  .foot {
    margin: 0;
    padding: 10px 14px 12px;
    font-size: 9px;
    color: var(--edge);
    line-height: 1.4;
    border-top: 1px solid rgba(185, 215, 234, 0.35);
  }
</style>
