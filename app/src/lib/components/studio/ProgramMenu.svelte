<script lang="ts">
  import { onDestroy } from 'svelte'
  import { get } from 'svelte/store'
  import MenuButton from './MenuButton.svelte'
  import { loaded, program, athleteProfile, studioConfig } from '../../store'
  import { downloadCoachHandoffOverviewPdf, downloadCoachHandoffPdf } from '../../export/coachHandoffPrint'
  import { programAudioBlob } from '../../music/programAudio'
  import { revokeShareDownloadUrl, runShareExport } from '../../studio/shareExport'
  import { glyphOverrides, glyphScale } from '../../preferences/glyphPrefs'
  import { studioTheme, buildFromPrefs } from '../../studio/studioTheme'
  import { setHandoffThemeCssVars } from '../../export/handoffTheme'

  interface Props {
    hasDoc: boolean
    onNewProgram: () => void
    onOpen: () => void
    onGoToLibrary: () => void
    onVersions: () => void
    onClearProgram: () => void
    onStatus?: (text: string | null, kind?: 'info' | 'error') => void
  }

  let { hasDoc, onNewProgram, onOpen, onGoToLibrary, onVersions, onClearProgram, onStatus }: Props = $props()

  let phase = $state<'idle' | 'preparing' | 'ready' | 'error'>('idle')
  let downloadUrl = $state<string | null>(null)
  let downloadName = $state('program.edges')
  let includeMusic = $state(false)
  let includeAthlete = $state(false)
  let handoffArrows = $state(true)
  let handoffOverviewLayout = $state(false)
  let handoffBusy = $state(false)
  /** Options used for the current ready export — download stale when toggles diverge. */
  let exportedIncludeMusic = $state(false)
  let exportedIncludeAthlete = $state(false)

  const hasAudio = $derived(Boolean(programAudioBlob($loaded) && $program?.music?.audioRef))
  const hasAthlete = $derived(Boolean($athleteProfile))
  const downloadStale = $derived(
    phase === 'ready' &&
      downloadUrl !== null &&
      (includeMusic !== exportedIncludeMusic || includeAthlete !== exportedIncludeAthlete),
  )
  const downloadEnabled = $derived(phase === 'ready' && downloadUrl !== null && !downloadStale)

  function setStatus(text: string | null, kind: 'info' | 'error' = 'info') {
    onStatus?.(text, kind)
  }

  function docKeyFor(p: typeof $program): string {
    if (!p) return ''
    return `${p.formatVersion}|${p.meta?.title ?? ''}|${p.events.length}|${p.music?.audioRef ?? ''}|${$athleteProfile?.athleteId ?? ''}`
  }

  function resetDownload() {
    revokeShareDownloadUrl(downloadUrl)
    downloadUrl = null
    phase = 'idle'
    exportedIncludeMusic = false
    exportedIncludeAthlete = false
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

  async function onHandoffPdfClick() {
    const doc = get(program)
    if (!doc || handoffBusy) return
    handoffBusy = true
    setStatus('Preparing handoff sheet…', 'info')
    try {
      const profile = get(athleteProfile)
      const prefs = get(studioConfig)
      const athleteLabel = profile?.label?.trim() || 'Athlete'
      const handoffOptions = {
        showPathDirectionMarkers: handoffArrows,
        athleteLabel,
        rinkLinePreset: prefs.rinkLinePreset,
        showHockeyMarkers: prefs.showHockeyMarkers,
        glyphOverrides: get(glyphOverrides),
        glyphScale: get(glyphScale),
      }
      // Printed sheets always render in light mode to save ink, even with a dark Studio theme
      // active — re-derive the coach's own preset in light mode rather than reading whatever's
      // currently live on the DOM.
      const lightTheme = buildFromPrefs({ ...get(studioTheme).prefs, mode: 'light' })
      setHandoffThemeCssVars(lightTheme.cssVars)
      try {
        const result = handoffOverviewLayout
          ? await downloadCoachHandoffOverviewPdf(doc, handoffOptions)
          : await downloadCoachHandoffPdf(doc, handoffOptions)
        setStatus(`Downloaded ${result.filename}`, 'info')
        window.setTimeout(() => setStatus(null, 'info'), 5000)
      } finally {
        setHandoffThemeCssVars(null)
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Handoff PDF failed', 'error')
    } finally {
      handoffBusy = false
    }
  }

  async function onShareClick() {
    if (phase === 'preparing') return
    setStatus('Preparing export…', 'info')
    revokeShareDownloadUrl(downloadUrl)
    downloadUrl = null
    phase = 'preparing'
    const startedKey = docKeyFor(get(program))
    const gen = exportGeneration
    try {
      const result = await runShareExport(includeMusic, includeAthlete)
      if (gen !== exportGeneration || startedKey !== docKeyFor(get(program))) {
        revokeShareDownloadUrl(result.downloadUrl)
        return
      }
      downloadName = result.downloadName
      downloadUrl = result.downloadUrl
      exportedIncludeMusic = includeMusic
      exportedIncludeAthlete = includeAthlete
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

<MenuButton label="File" icon="folder" iconOnly appearance="icon">
  {#snippet menu()}
    <button type="button" class="menu-item" onclick={onNewProgram}>
      New program… <span class="menu-kbd">⌘N</span>
    </button>
    <button type="button" class="menu-item" onclick={onOpen}>Open .edges…</button>
    <button type="button" class="menu-item" disabled={!hasDoc} onclick={onGoToLibrary}>
      Library…
    </button>
    <div class="menu-sep" role="separator"></div>
    <div class="menu-block export-block">
      <div class="export-group-label">Handoff sheet (PDF) — for another coach</div>
      <div class="toggle-row" class:disabled={!hasDoc}>
        <span class="switch">
          <input
            type="checkbox"
            bind:checked={handoffArrows}
            disabled={!hasDoc}
            title="Show direction chevrons on paths in the handoff map"
          />
          <span class="switch-track"></span>
        </span>
        <span class="toggle-label">Direction arrows on paths</span>
      </div>
      <div class="toggle-row" class:disabled={!hasDoc}>
        <span class="switch">
          <input
            type="checkbox"
            bind:checked={handoffOverviewLayout}
            disabled={!hasDoc}
            title="One landscape page, one full-program map — no per-chapter tables yet"
          />
          <span class="switch-track"></span>
        </span>
        <span class="toggle-label">Overview layout (experimental)</span>
      </div>
      <button
        type="button"
        class="share-btn"
        disabled={!hasDoc || handoffBusy}
        onclick={onHandoffPdfClick}
      >
        {handoffBusy ? 'Preparing…' : 'Download handoff sheet (PDF)'}
      </button>
    </div>
    <div class="menu-sep" role="separator"></div>
    <div class="menu-block export-block">
      <div class="export-group-label">Share .edges — for another EDGES user</div>
      <div class="toggle-row" class:disabled={!hasDoc || !hasAudio}>
        <span class="switch">
          <input
            type="checkbox"
            bind:checked={includeMusic}
            disabled={!hasDoc || !hasAudio}
            title={hasAudio ? 'Embed audio in shared package' : 'Attach music to enable'}
          />
          <span class="switch-track"></span>
        </span>
        <span class="toggle-label">Include music</span>
      </div>
      <div class="toggle-row" class:disabled={!hasDoc || !hasAthlete}>
        <span class="switch">
          <input
            type="checkbox"
            bind:checked={includeAthlete}
            disabled={!hasDoc || !hasAthlete}
            title={hasAthlete ? 'Embed athlete profile in shared package' : 'Load athlete profile to enable'}
          />
          <span class="switch-track"></span>
        </span>
        <span class="toggle-label">Include athlete</span>
      </div>
      <button
        type="button"
        class="share-btn"
        disabled={!hasDoc || phase === 'preparing'}
        onclick={onShareClick}
      >
        {phase === 'preparing' ? 'Preparing…' : 'Share .edges'}
      </button>
      {#if phase === 'ready' && downloadUrl}
        {#if downloadEnabled}
          <a
            class="download-link"
            href={downloadUrl}
            download={downloadName}
            onclick={onDownloadClick}
          >
            Download
          </a>
        {:else}
          <span
            class="download-link disabled"
            title="Share .edges again to refresh the download with current options"
          >
            Download
          </span>
        {/if}
      {/if}
    </div>
    <div class="menu-sep" role="separator"></div>
    <button type="button" class="menu-item" disabled={!hasDoc} onclick={onVersions}>
      Versions…
    </button>
    <div class="menu-sep" role="separator"></div>
    <button type="button" class="menu-item danger" disabled={!hasDoc} onclick={onClearProgram}>
      Clear program…
    </button>
  {/snippet}
</MenuButton>

<style>
  .export-block {
    gap: 8px;
  }
  .export-group-label {
    font-size: var(--type-micro);
    font-weight: 600;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    color: var(--edge);
  }
  .toggle-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 10px;
    font-size: var(--type-md);
    color: var(--ink);
    user-select: none;
  }
  .toggle-row.disabled {
    opacity: 0.45;
  }
  .toggle-label {
    line-height: 1.3;
  }
  .share-btn,
  .download-link {
    border: 1px solid var(--border-frost-strong);
    background: var(--surface-input-overlay);
    padding: 6px 12px;
    font-size: var(--type-md);
    color: var(--ink);
    border-radius: var(--control-radius);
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
    background: var(--hover-accent-medium);
    border-color: var(--active-accent-border);
    font-weight: 600;
    animation: export-pulse 1.2s ease-in-out infinite;
  }
  .download-link.disabled {
    opacity: 0.45;
    cursor: not-allowed;
    animation: none;
    box-shadow: none;
    background: var(--surface-input-overlay);
    border-color: var(--border-frost-strong);
    font-weight: 500;
  }
  @keyframes export-pulse {
    0%,
    100% {
      box-shadow: 0 0 0 0 var(--ring-accent-pulse);
    }
    50% {
      box-shadow: 0 0 0 4px var(--surface-accent-muted);
    }
  }
</style>
