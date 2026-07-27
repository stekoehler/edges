<script lang="ts">
  import { onMount } from 'svelte'
  import { audioUrl } from '../lib/document/domains/musicStore'
  import {
    handleTransportPlaybackEnded,
    handleTransportTimeUpdate,
    registerTransportAudioElement,
    seekTransport,
    toggleTransportPlayback,
  } from '../lib/document/domains/transportControl'
  import { isPlaying } from '../lib/document/domains/transportStore'
  import { formatTransportTime } from '../lib/studio/transportTime'
  import type { RinksideProjectionSnapshot } from './projection'

  interface Props {
    snapshot: RinksideProjectionSnapshot
  }

  let { snapshot }: Props = $props()

  let audioSrc = $state<string | null>(null)
  let playing = $state(false)
  let audioEl: HTMLAudioElement | undefined = $state()
  let scrubTrack: HTMLDivElement | undefined = $state()
  let scrubbing = $state(false)
  let scrubPreviewSec = $state<number | null>(null)
  let seekAnnouncement = $state('')

  const duration = $derived(snapshot.doc?.music.durationSec ?? 0)
  const hasAudio = $derived(Boolean(audioSrc))
  const displaySec = $derived(scrubPreviewSec ?? snapshot.playheadSec)
  const trackLabel = $derived(
    snapshot.doc?.music.sourceLabel?.trim() || (hasAudio ? 'Attached track' : 'No music attached'),
  )
  const progressPct = $derived(duration > 0 ? Math.min(100, (displaySec / duration) * 100) : 0)

  onMount(() => {
    const unsubAudio = audioUrl.subscribe((value) => {
      audioSrc = value
    })
    const unsubPlaying = isPlaying.subscribe((value) => {
      playing = value
    })
    return () => {
      unsubAudio()
      unsubPlaying()
    }
  })

  $effect(() => {
    registerTransportAudioElement(audioEl ?? null)
  })

  function secFromClientX(clientX: number): number {
    if (!scrubTrack || duration <= 0) return 0
    const rect = scrubTrack.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    return ratio * duration
  }

  function announceSeek(sec: number) {
    seekAnnouncement = `Position ${formatTransportTime(sec)}`
  }

  function onScrubPointerDown(event: PointerEvent) {
    if (!duration || !scrubTrack) return
    scrubbing = true
    scrubTrack.setPointerCapture(event.pointerId)
    const sec = seekTransport(secFromClientX(event.clientX))
    scrubPreviewSec = sec
    announceSeek(sec)
  }

  function onScrubPointerMove(event: PointerEvent) {
    if (!scrubbing || !scrubTrack) return
    const sec = seekTransport(secFromClientX(event.clientX))
    scrubPreviewSec = sec
    announceSeek(sec)
  }

  function onScrubPointerUp(event: PointerEvent) {
    if (!scrubbing || !scrubTrack) return
    scrubbing = false
    scrubPreviewSec = null
    scrubTrack.releasePointerCapture(event.pointerId)
  }

  function onScrubKeydown(event: KeyboardEvent) {
    if (!duration) return
    const step = event.shiftKey ? 5 : 1
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault()
      const sec = seekTransport(Math.max(0, snapshot.playheadSec - step))
      announceSeek(sec)
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault()
      const sec = seekTransport(Math.min(duration, snapshot.playheadSec + step))
      announceSeek(sec)
    } else if (event.key === 'Home') {
      event.preventDefault()
      announceSeek(seekTransport(0))
    } else if (event.key === 'End') {
      event.preventDefault()
      announceSeek(seekTransport(duration))
    }
  }

  function onTogglePlay() {
    toggleTransportPlayback()
  }
</script>

<div class="rinkside-transport" role="region" aria-label="Music transport">
  <div class="transport-top">
    <button
      type="button"
      class="play-btn"
      class:playing
      disabled={!hasAudio}
      aria-pressed={playing}
      aria-label={playing ? 'Pause' : 'Play'}
      onclick={onTogglePlay}
    >
      <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
    </button>
    <div class="transport-meta">
      <span class="timecode data" aria-live="polite">
        {formatTransportTime(displaySec)} / {formatTransportTime(duration)}
      </span>
      <span class="track-label">{trackLabel}</span>
    </div>
  </div>

  <div
    class="scrub-hit"
    class:scrubbing
    bind:this={scrubTrack}
    onpointerdown={onScrubPointerDown}
    onpointermove={onScrubPointerMove}
    onpointerup={onScrubPointerUp}
    onpointercancel={onScrubPointerUp}
  >
    <div
      class="scrub-track"
      role="slider"
      tabindex="0"
      aria-label="Playback position"
      aria-valuemin={0}
      aria-valuemax={duration}
      aria-valuenow={displaySec}
      aria-disabled={duration <= 0}
      onkeydown={onScrubKeydown}
    >
      <div class="scrub-fill" style:width="{progressPct}%"></div>
      <div class="scrub-thumb" style:left="{progressPct}%"></div>
    </div>
  </div>

  <span class="sr-only" aria-live="polite">
    {#if seekAnnouncement}
      {seekAnnouncement}
    {:else if snapshot.playbackNowLabel}
      {snapshot.playbackNowLabel}
    {/if}
  </span>

  {#if audioSrc}
    <audio
      bind:this={audioEl}
      src={audioSrc}
      preload="metadata"
      ontimeupdate={handleTransportTimeUpdate}
      onended={handleTransportPlaybackEnded}
    ></audio>
  {/if}
</div>

<style>
  .rinkside-transport {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    width: 100%;
  }
  .transport-top {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--rinkside-row-min-height);
  }
  .play-btn {
    flex-shrink: 0;
    width: var(--rinkside-row-min-height);
    height: var(--rinkside-row-min-height);
    border-radius: 999px;
    border: 1px solid color-mix(in oklab, var(--accent) 35%, var(--ink));
    background: color-mix(in oklab, var(--accent) 14%, var(--ice));
    color: var(--accent);
    font-size: 0.95rem;
    line-height: 1;
    cursor: pointer;
    touch-action: manipulation;
  }
  .play-btn.playing {
    background: color-mix(in oklab, var(--accent) 22%, var(--ice));
  }
  .play-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .transport-meta {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .timecode {
    font-size: var(--type-sm);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }
  .track-label {
    font-size: var(--type-caption);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--edge);
  }
  .scrub-hit {
    min-height: var(--rinkside-row-min-height);
    display: flex;
    align-items: center;
    padding: 0 var(--space-1);
    touch-action: none;
    cursor: pointer;
  }
  .scrub-track {
    position: relative;
    width: 100%;
    height: 8px;
    border-radius: 999px;
    background: color-mix(in oklab, var(--ink) 10%, var(--ice));
    overflow: visible;
    outline: none;
  }
  .scrub-track:focus-visible {
    box-shadow: 0 0 0 2px var(--focus-ring-color, var(--accent));
  }
  .scrub-fill {
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(
      90deg,
      color-mix(in oklab, var(--accent) 70%, var(--ink)),
      var(--accent)
    );
    opacity: 0.9;
    pointer-events: none;
  }
  .scrub-thumb {
    position: absolute;
    top: 50%;
    width: 16px;
    height: 16px;
    margin-left: -8px;
    transform: translateY(-50%);
    border-radius: 999px;
    background: var(--surface-scrub-handle, var(--accent));
    border: 2px solid color-mix(in oklab, var(--ice) 70%, var(--accent));
    box-shadow: 0 1px 4px color-mix(in oklab, var(--ink) 18%, transparent);
    pointer-events: none;
    opacity: 0;
    transition: opacity 120ms ease;
  }
  .scrub-hit.scrubbing .scrub-thumb,
  .scrub-hit:hover .scrub-thumb,
  .scrub-track:focus-visible .scrub-thumb {
    opacity: 1;
  }
  .scrub-hit.scrubbing .scrub-track {
    height: 10px;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
  @media (prefers-reduced-motion: reduce) {
    .scrub-thumb {
      transition: none;
    }
  }
</style>
