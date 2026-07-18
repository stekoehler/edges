<script lang="ts">
  import { onDestroy } from 'svelte'
  import { get } from 'svelte/store'
  import MenuButton from './MenuButton.svelte'
  import { loaded, program } from '../../store'
  import { revokeShareDownloadUrl, runShareExport } from '../../studio/shareExport'

  interface Props {
    hasDoc: boolean
    onNewProgram: () => void
    onOpen: () => void
    onVersions: () => void
    onClearProgram: () => void
    onStatus?: (text: string | null, kind?: 'info' | 'error') => void
  }

  let { hasDoc, onNewProgram, onOpen, onVersions, onClearProgram, onStatus }: Props = $props()

  let phase = $state<'idle' | 'preparing' | 'ready' | 'error'>('idle')
  let downloadUrl = $state<string | null>(null)
  let downloadName = $state('program.edges')
  let includeMusic = $state(false)

  const hasAudio = $derived(Boolean($loaded?.audioBlob && $program?.music?.audioRef))

  function setStatus(text: string | null, kind: 'info' | 'error' = 'info') {
    onStatus?.(text, kind)
  }

  function docKeyFor(p: typeof $program): string {
    if (!p) return ''
    return `${p.formatVersion}|${p.meta?.title ?? ''}|${p.events.length}|${p.music?.audioRef ?? ''}`
  }

  function resetDownload() {
    revokeShareDownloadUrl(downloadUrl)
    downloadUrl = null
    phase = 'idle'
  }

  let docKey = $state<string | null>(null)
  let exportGeneration = 0

  $effect(() => {
    const key = docKeyFor($program)
    if (docKey !== null && key !== docKey) {
      exportGeneration++
      resetDownload()
    }
    docKey = key
  })

  onDestroy(() => {
    revokeShareDownloadUrl(downloadUrl)
  })

  async function onShareClick() {
    if (phase === 'preparing') return
    setStatus('Preparing export…', 'info')
    revokeShareDownloadUrl(downloadUrl)
    downloadUrl = null
    phase = 'preparing'
    const startedKey = docKeyFor(get(program))
    const gen = exportGeneration
    try {
      const result = await runShareExport(includeMusic)
      if (gen !== exportGeneration || startedKey !== docKeyFor(get(program))) {
        revokeShareDownloadUrl(result.downloadUrl)
        return
      }
      downloadName = result.downloadName
      downloadUrl = result.downloadUrl
      phase = 'ready'
      setStatus(`Export ready (${result.kb} KB, ${result.mode}) — click Download`, 'info')
    } catch (err) {
      if (gen !== exportGeneration) return
      phase = 'error'
      revokeShareDownloadUrl(downloadUrl)
      downloadUrl = null
      setStatus(err instanceof Error ? err.message : 'Export failed', 'error')
    }
  }

  function onDownloadClick() {
    setStatus(`Downloaded ${downloadName}`, 'info')
    window.setTimeout(() => setStatus(null, 'info'), 5000)
  }
</script>

<MenuButton label="Program">
  {#snippet menu()}
    <button type="button" class="menu-item" onclick={onNewProgram}>
      New program… <span class="menu-kbd">⌘N</span>
    </button>
    <button type="button" class="menu-item" onclick={onOpen}>Open .edges…</button>
    <div class="menu-sep" role="separator"></div>
    <div class="menu-block export-block">
      <label class="switch-row" title={hasAudio ? 'Embed audio in shared package' : 'Attach music to enable'}>
        <span class="switch-label">Include music</span>
        <input
          type="checkbox"
          role="switch"
          class="switch-input"
          bind:checked={includeMusic}
          disabled={!hasDoc || !hasAudio}
        />
      </label>
      <button
        type="button"
        class="share-btn"
        disabled={!hasDoc || phase === 'preparing'}
        onclick={onShareClick}
      >
        {phase === 'preparing' ? 'Preparing…' : 'Share .edges'}
      </button>
      {#if phase === 'ready' && downloadUrl}
        <a class="download-link" href={downloadUrl} download={downloadName} onclick={onDownloadClick}>
          Download
        </a>
      {/if}
    </div>
    <div class="menu-sep" role="separator"></div>
    <button type="button" class="menu-item" disabled={!hasDoc} onclick={onVersions}>
      Versions…
    </button>
    <div class="menu-sep" role="separator"></div>
    <button type="button" class="menu-item" disabled={!hasDoc} onclick={onClearProgram}>
      Clear program…
    </button>
  {/snippet}
</MenuButton>

<style>
  .export-block {
    gap: 8px;
  }
  .switch-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-size: 11px;
    color: var(--ink);
    cursor: pointer;
    user-select: none;
  }
  .switch-label {
    flex: 1;
  }
  .switch-input {
    width: 34px;
    height: 18px;
    margin: 0;
    accent-color: var(--accent, #769fcd);
    cursor: pointer;
  }
  .switch-input:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .share-btn,
  .download-link {
    border: 1px solid rgba(185, 215, 234, 0.65);
    background: rgba(255, 255, 255, 0.45);
    padding: 6px 12px;
    font-size: 11px;
    color: var(--ink);
    border-radius: 0;
    font-family: inherit;
    text-align: center;
    text-decoration: none;
    cursor: pointer;
  }
  .share-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .download-link {
    background: rgba(118, 159, 205, 0.22);
    border-color: rgba(118, 159, 205, 0.85);
    font-weight: 600;
    animation: export-pulse 1.2s ease-in-out infinite;
  }
  @keyframes export-pulse {
    0%,
    100% {
      box-shadow: 0 0 0 0 rgba(118, 159, 205, 0.35);
    }
    50% {
      box-shadow: 0 0 0 4px rgba(118, 159, 205, 0.12);
    }
  }
</style>
