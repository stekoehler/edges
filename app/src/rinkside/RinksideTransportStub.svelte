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
  import {
    findEventAtPlayhead,
    getProgramChapters,
    getSortedEvents,
    programEventLabel,
    snapTransportSecToBoundaries,
    stepTransportToAdjacentChapterStart,
    stepTransportToAdjacentEventStart,
  } from '../lib/document/read'
  import { formatTransportTime } from '../lib/studio/transportTime'
  import { sortChapters } from '../lib/studio/chapters'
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
  const progressPct = $derived(duration > 0 ? Math.min(100, (displaySec / duration) * 100) : 0)
  const eventTicks = $derived(
    duration > 0 && snapshot.doc
      ? getSortedEvents(snapshot.doc).map((event) => ({
          id: event.id,
          pct: (event.time.startSec / duration) * 100,
          kind: 'element' as const,
        }))
      : [],
  )
  const chapterTicks = $derived(
    duration > 0 && snapshot.doc
      ? sortChapters(getProgramChapters(snapshot.doc)).map((chapter) => ({
          id: chapter.id,
          pct: (chapter.startSec / duration) * 100,
          kind: 'chapter' as const,
        }))
      : [],
  )
  const hasChapters = $derived(snapshot.chapterCount > 0)
  const currentChapterLabel = $derived(snapshot.sessionScope.chapter?.label ?? '')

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

  function announceSeek(sec: number, snapped = false) {
    const event = findEventAtPlayhead(snapshot.doc, sec)
    const position = formatTransportTime(sec)
    if (event && snapped) {
      seekAnnouncement = `Position ${position}, ${programEventLabel(event)}`
      return
    }
    seekAnnouncement = `Position ${position}`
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
    const raw = secFromClientX(event.clientX)
    const snapped = snapTransportSecToBoundaries(snapshot.doc, raw)
    seekTransport(snapped)
    scrubPreviewSec = null
    scrubTrack.releasePointerCapture(event.pointerId)
    announceSeek(snapped, true)
  }

  function onScrubKeydown(event: KeyboardEvent) {
    if (!duration) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault()
      const sec = event.shiftKey
        ? seekTransport(Math.max(0, snapshot.playheadSec - 1))
        : seekTransport(stepTransportToAdjacentEventStart(snapshot.doc, snapshot.playheadSec, -1))
      announceSeek(sec, !event.shiftKey)
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault()
      const sec = event.shiftKey
        ? seekTransport(Math.min(duration, snapshot.playheadSec + 1))
        : seekTransport(stepTransportToAdjacentEventStart(snapshot.doc, snapshot.playheadSec, 1))
      announceSeek(sec, !event.shiftKey)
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

  function stepChapter(delta: -1 | 1) {
    if (!duration) return
    const sec = seekTransport(stepTransportToAdjacentChapterStart(snapshot.doc, snapshot.playheadSec, delta))
    announceSeek(sec, true)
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
      {#if hasChapters}
        <div class="chapter-rail" role="group" aria-label="Chapter navigation">
          <button
            type="button"
            class="chapter-step"
            aria-label="Previous chapter"
            disabled={!duration}
            onclick={() => stepChapter(-1)}
          >
            <span aria-hidden="true">‹</span>
          </button>
          <span class="chapter-name" title={currentChapterLabel}>{currentChapterLabel}</span>
          <button
            type="button"
            class="chapter-step"
            aria-label="Next chapter"
            disabled={!duration}
            onclick={() => stepChapter(1)}
          >
            <span aria-hidden="true">›</span>
          </button>
        </div>
      {/if}
    </div>
  </div>

  <div class="scrub-hit" class:scrubbing class:has-duration={duration > 0}>
    <div
      class="scrub-track"
      role="slider"
      tabindex="0"
      aria-label="Playback position"
      aria-valuemin={0}
      aria-valuemax={duration}
      aria-valuenow={displaySec}
      aria-disabled={duration <= 0}
      bind:this={scrubTrack}
      onpointerdown={onScrubPointerDown}
      onpointermove={onScrubPointerMove}
      onpointerup={onScrubPointerUp}
      onpointercancel={onScrubPointerUp}
      onkeydown={onScrubKeydown}
    >
      {#each chapterTicks as tick (tick.id)}
        <span class="scrub-tick scrub-tick--chapter" style:left="{tick.pct}%" aria-hidden="true"></span>
      {/each}
      {#each eventTicks as tick (tick.id)}
        <span class="scrub-tick" style:left="{tick.pct}%" aria-hidden="true"></span>
      {/each}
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
    gap: var(--space-1);
    width: 100%;
  }
  .transport-top {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 0;
  }
  .play-btn {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    padding: 0;
    border-radius: 999px;
    border: 1px solid color-mix(in oklab, var(--accent) 35%, var(--ink));
    background: color-mix(in oklab, var(--accent) 14%, var(--ice));
    color: var(--accent);
    font-size: 0.95rem;
    line-height: 1;
    cursor: pointer;
    touch-action: manipulation;
  }
  .play-btn span {
    display: block;
    transform: translateX(1px);
  }
  .play-btn.playing span {
    transform: none;
    font-size: 0.75rem;
    letter-spacing: -0.12em;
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
  .chapter-rail {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    width: fit-content;
    max-width: 100%;
  }
  .chapter-step {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    padding: 0;
    border-radius: 999px;
    border: 1px solid color-mix(in oklab, var(--ink) 16%, transparent);
    background: color-mix(in oklab, var(--ice-deep, var(--ice)) 90%, transparent);
    color: var(--accent);
    font-size: 1.1rem;
    line-height: 1;
    cursor: pointer;
    touch-action: manipulation;
  }
  .chapter-step:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .chapter-name {
    min-width: 0;
    max-width: 11rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--type-caption);
    font-weight: 500;
    color: var(--edge);
  }
  .scrub-hit {
    min-height: var(--rinkside-scrub-hit-min, 3rem);
    display: flex;
    align-items: center;
    padding: var(--space-1) var(--space-1);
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
    touch-action: none;
    cursor: pointer;
  }
  .scrub-track:focus-visible {
    box-shadow: 0 0 0 2px var(--focus-ring-color, var(--accent));
  }
  .scrub-tick {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    margin-left: -0.5px;
    background: color-mix(in oklab, var(--ink) 22%, transparent);
    pointer-events: none;
  }
  .scrub-tick--chapter {
    width: 2px;
    margin-left: -1px;
    background: color-mix(in oklab, var(--accent) 35%, transparent);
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
    width: 20px;
    height: 20px;
    margin-left: -10px;
    transform: translateY(-50%);
    border-radius: 999px;
    background: var(--surface-scrub-handle, var(--accent));
    border: 2px solid color-mix(in oklab, var(--ice) 70%, var(--accent));
    box-shadow: 0 2px 6px color-mix(in oklab, var(--ink) 20%, transparent);
    pointer-events: none;
    opacity: 0;
    transition: opacity 120ms ease, width 120ms ease, height 120ms ease, margin-left 120ms ease;
  }
  .scrub-hit.has-duration .scrub-thumb {
    opacity: 1;
  }
  .scrub-hit.scrubbing .scrub-thumb,
  .scrub-hit:hover .scrub-thumb,
  .scrub-track:focus-visible .scrub-thumb {
    opacity: 1;
    width: 22px;
    height: 22px;
    margin-left: -11px;
  }
  .scrub-hit.scrubbing .scrub-track {
    height: 12px;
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
