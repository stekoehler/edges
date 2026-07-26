<script lang="ts">
  import {
    attachMusic,
    clearMusic,
    loaded,
    musicNotice,
    program,
  } from '../../store'

  interface Props {
    variant?: 'default' | 'transport'
    onStatus?: (text: string | null, kind?: 'info' | 'error') => void
    onOpenBeatEditor?: () => void
  }

  let { variant = 'default', onStatus, onOpenBeatEditor }: Props = $props()

  let fileInput: HTMLInputElement | undefined = $state()
  let busy = $state(false)

  const music = $derived($program?.music)
  const hasAudio = $derived(Boolean($loaded?.audioBlob && music?.audioRef))
  const shortHash = $derived(music?.audioRef?.slice(7, 15) ?? '')

  function formatDuration(sec: number): string {
    const m = Math.floor(sec / 60)
    const s = Math.floor(sec % 60)
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  function onAttachClick() {
    fileInput?.click()
  }

  async function onFileChange(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    busy = true
    onStatus?.('Attaching music…', 'info')
    try {
      await attachMusic(file)
      onStatus?.(`Attached ${file.name}`, 'info')
      window.setTimeout(() => onStatus?.(null, 'info'), 4000)
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Attach failed', 'error')
    } finally {
      busy = false
    }
  }

  async function onRemoveClick() {
    busy = true
    try {
      await clearMusic()
      onStatus?.('Music removed', 'info')
      window.setTimeout(() => onStatus?.(null, 'info'), 3000)
    } finally {
      busy = false
    }
  }
</script>

<div class="music-controls" class:transport={variant === 'transport'}>
  <input
    bind:this={fileInput}
    type="file"
    accept="audio/*"
    hidden
    onchange={onFileChange}
  />
  <button type="button" disabled={!$program || busy} onclick={onAttachClick} title="Attach music file">
    {variant === 'transport' ? 'Attach' : 'Music'}
  </button>
  {#if music}
    <span class="music-meta data" title={music.sourceLabel ?? 'No file label'}>
      {#if hasAudio}
        {music.sourceLabel ?? 'Attached'}
        · {formatDuration(music.durationSec)}
        {#if shortHash}
          · {shortHash}
        {/if}
      {:else}
        No audio · {formatDuration(music.durationSec)}
      {/if}
    </span>
    {#if hasAudio}
      <button type="button" class="subtle" disabled={busy} onclick={onRemoveClick}>Remove</button>
      <button type="button" class="subtle" disabled={!$program} onclick={() => onOpenBeatEditor?.()}>
        Beats…
      </button>
    {/if}
  {/if}
  {#if $musicNotice}
    <span class="music-warn">{$musicNotice}</span>
  {/if}
</div>

<style>
  .music-controls {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 320px;
  }
  .music-controls.transport {
    max-width: 260px;
    gap: 4px;
  }
  .music-controls.transport .music-meta {
    max-width: 120px;
    font-size: var(--type-caption);
  }
  .music-controls button {
    border: 1px solid var(--border-frost-strong);
    background: var(--surface-input-overlay);
    padding: 6px 10px;
    font-size: var(--type-md);
    color: var(--ink);
    border-radius: var(--control-radius);
    font-family: inherit;
  }
  .music-controls button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .music-meta {
    font-size: var(--type-sm);
    opacity: 0.85;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 180px;
  }
  .music-warn {
    font-size: var(--type-sm);
    color: var(--warn);
    white-space: nowrap;
  }
  .subtle {
    padding: 4px 8px !important;
    font-size: var(--type-sm) !important;
  }
</style>
