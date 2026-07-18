<script lang="ts">
  import { get } from 'svelte/store'
  import { program, loaded, getLoadedAudioBytes, getLoadedAudioMime } from '../../store'
  import {
    createExportDownloadUrl,
    exportFilename,
    prepareProgramExport,
    revokeExportDownloadUrl,
  } from '../../package/edges'

  interface Props {
    onStatus?: (text: string | null, kind?: 'info' | 'error') => void
  }

  let { onStatus }: Props = $props()

  let phase = $state<'idle' | 'preparing' | 'ready' | 'error'>('idle')
  let downloadUrl = $state<string | null>(null)
  let downloadName = $state('program.edges')
  let includeMusic = $state(false)

  function setStatus(text: string | null, kind: 'info' | 'error' = 'info') {
    onStatus?.(text, kind)
  }

  function resetDownload() {
    revokeExportDownloadUrl(downloadUrl)
    downloadUrl = null
  }

  async function onShareClick() {
    if (phase === 'preparing') return

    const doc = get(program)
    if (!doc) {
      phase = 'error'
      setStatus('No program loaded', 'error')
      return
    }

    phase = 'preparing'
    setStatus('Preparing export…', 'info')
    resetDownload()

    try {
      const audioBlob = get(loaded)?.audioBlob
      const audioBytes = includeMusic && audioBlob ? await getLoadedAudioBytes() : undefined
      if (includeMusic && doc.music.audioRef && !audioBytes) {
        throw new Error('No local audio — attach music or uncheck Include music')
      }
      const blob = await prepareProgramExport(doc, {
        embedAudio: includeMusic,
        audioBytes,
        audioMime: getLoadedAudioMime(),
      })
      downloadName = exportFilename(doc.meta?.title)
      downloadUrl = createExportDownloadUrl(blob)
      const kb = (blob.length / 1024).toFixed(1)
      phase = 'ready'
      const mode = includeMusic ? 'with music' : 'reference'
      setStatus(`Export ready (${kb} KB, ${mode}) — click Download`, 'info')
    } catch (err) {
      phase = 'error'
      resetDownload()
      setStatus(err instanceof Error ? err.message : 'Export failed', 'error')
    }
  }

  function onDownloadClick() {
    setStatus(`Downloaded ${downloadName}`, 'info')
    window.setTimeout(() => setStatus(null, 'info'), 5000)
  }
</script>

<div class="export-controls">
  <label class="embed" title="Embed audio bytes for coach-to-coach sharing">
    <input type="checkbox" bind:checked={includeMusic} />
    Include music
  </label>
  <button type="button" disabled={phase === 'preparing'} onclick={onShareClick}>
    {phase === 'preparing' ? 'Preparing…' : 'Share .edges'}
  </button>
  {#if phase === 'ready' && downloadUrl}
    <a class="export-ready" href={downloadUrl} download={downloadName} onclick={onDownloadClick}>
      Download
    </a>
  {/if}
</div>

<style>
  .export-controls {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .embed {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 10px;
    opacity: 0.9;
    user-select: none;
  }
  .export-controls button,
  .export-ready {
    border: 1px solid rgba(185, 215, 234, 0.65);
    background: rgba(255, 255, 255, 0.45);
    padding: 6px 12px;
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.4px;
    color: var(--ink);
    border-radius: 0;
    line-height: 1.2;
    font-family: inherit;
  }
  .export-controls button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .export-ready {
    display: inline-flex;
    align-items: center;
    background: rgba(118, 159, 205, 0.22);
    border-color: rgba(118, 159, 205, 0.85);
    font-weight: 600;
    text-decoration: none;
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
