<script lang="ts">
  import MusicManageMenu from './MusicManageMenu.svelte'
  import TransportPlayButton from './TransportPlayButton.svelte'
  import { formatTransportTime } from '../../studio/transportTime'
  import type { ProgramDocument } from '../../types'

  interface Props {
    doc: ProgramDocument
    timeSec: number
    playing: boolean
    hasAudio: boolean
    onTogglePlay: () => void
    onStatus?: (text: string | null, kind?: 'info' | 'error') => void
    onOpenBeatEditor?: () => void
  }

  let {
    doc,
    timeSec,
    playing,
    hasAudio,
    onTogglePlay,
    onStatus,
    onOpenBeatEditor,
  }: Props = $props()

  const trackLabel = $derived(
    doc.music.sourceLabel?.trim() || (hasAudio ? 'Attached track' : 'No music attached'),
  )
  const marquee = $derived(trackLabel.length > 18)
</script>

<div class="timeline-transport">
  <span class="timecode data" title="Playhead position">
    {formatTransportTime(timeSec)} / {formatTransportTime(doc.music.durationSec)}
  </span>
  <div class="track-title" title={trackLabel}>
    <span class="track-scroll" class:marquee>{trackLabel}</span>
  </div>
  <TransportPlayButton {playing} disabled={!hasAudio} onToggle={onTogglePlay} />
  <MusicManageMenu {onStatus} {onOpenBeatEditor} />
</div>

<style>
  .timeline-transport {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    min-width: 0;
    flex: 1;
  }
  .timecode {
    font-size: var(--type-sm);
    opacity: 0.9;
    white-space: nowrap;
    flex-shrink: 0;
    font-variant-numeric: tabular-nums;
  }
  .track-title {
    overflow: hidden;
    min-width: 48px;
    max-width: min(180px, 28vw);
    flex: 0 1 auto;
    mask-image: linear-gradient(90deg, transparent, black 6px, black calc(100% - 6px), transparent);
  }
  .track-scroll {
    display: inline-block;
    font-size: var(--type-sm);
    color: var(--ink);
    white-space: nowrap;
    opacity: 0.88;
  }
  .track-scroll.marquee {
    padding-left: 100%;
    animation: track-marquee 14s linear infinite;
  }
  .track-scroll.marquee:hover {
    animation-play-state: paused;
  }
  @keyframes track-marquee {
    0% {
      transform: translateX(0);
    }
    100% {
      transform: translateX(-100%);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .track-scroll.marquee {
      animation: none;
      padding-left: 0;
    }
  }
</style>
