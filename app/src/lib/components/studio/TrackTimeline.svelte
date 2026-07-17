<script lang="ts">
  import { formatTimelineSec, TRACK_LANES } from '../../studio/colors'
  import type { ProgramDocument } from '../../types'

  interface Props {
    doc: ProgramDocument
    playheadSec?: number
    selected?: string | null
    onSelect?: (id: string) => void
    onSeek?: (sec: number) => void
  }

  let { doc, playheadSec = 0, selected = null, onSelect, onSeek }: Props = $props()

  const duration = $derived(doc.music.durationSec)

  const majorStep = $derived(duration > 120 ? 20 : 10)
  const minorStep = $derived(majorStep / 2)

  const majorTicks = $derived(
    Array.from({ length: Math.floor(duration / majorStep) + 1 }, (_, i) => i * majorStep),
  )
  const minorTicks = $derived(
    Array.from({ length: Math.floor(duration / minorStep) + 1 }, (_, i) => i * minorStep).filter(
      (t) => t % majorStep !== 0,
    ),
  )

  type Track = {
    id: keyof typeof TRACK_LANES
    label: string
    laneColor: string
    clipColor: string
    height: number
    clips: { id: string; start: number; dur: number; label: string }[]
  }

  const tracks = $derived.by((): Track[] => {
    const el = doc.events
      .filter((e) => e.kind === 'element' && e.element)
      .map((e) => ({
        id: e.id,
        start: e.time.startSec,
        dur: e.time.durationSec ?? 1.2,
        label: e.element!.code,
      }))

    const steps = doc.events
      .filter((e) => ['transition', 'step', 'choreo'].includes(e.kind))
      .map((e) => ({
        id: e.id,
        start: e.time.startSec,
        dur: e.time.durationSec ?? 2,
        label: e.label?.slice(0, 12) ?? e.kind,
      }))

    const theat = doc.events
      .filter((e) => e.kind === 'theatrical')
      .map((e) => ({
        id: e.id,
        start: e.time.startSec,
        dur: e.time.durationSec ?? 2,
        label: e.beat?.intent?.split('.').pop() ?? 'beat',
      }))

    const expr = (doc.annotations ?? []).map((a) => ({
      id: a.id,
      start: a.atSec ?? 0,
      dur: 1.5,
      label: a.role.slice(0, 8),
    }))

    const phraseClips = (doc.music.phrases ?? []).map((p, i) => {
      const next = doc.music.phrases![i + 1]
      const end = next?.startSec ?? duration
      return {
        id: p.id,
        start: p.startSec,
        dur: end - p.startSec,
        label: p.label,
      }
    })

    const lane = (id: keyof typeof TRACK_LANES, height: number, clips: Track['clips']) => ({
      id,
      label: TRACK_LANES[id].label,
      laneColor: TRACK_LANES[id].color,
      clipColor: TRACK_LANES[id].clip,
      height,
      clips,
    })

    return [
      lane('ruler', 38, []),
      lane('elements', 34, el),
      lane('steps', 28, steps),
      lane('music', 30, phraseClips),
      lane('expression', 26, expr),
      lane('theatrical', 24, theat),
    ]
  })

  function pct(sec: number) {
    return (sec / duration) * 100
  }

  function seekFromEvent(e: MouseEvent, trackEl: HTMLElement) {
    const rect = trackEl.getBoundingClientRect()
    const p = (e.clientX - rect.left) / rect.width
    onSeek?.(p * duration)
  }
</script>

<div class="tracks pane-fill">
  <div class="head">
    <span class="label">Timeline</span>
    <span class="time data">{formatTimelineSec(playheadSec)} / {formatTimelineSec(duration)}</span>
  </div>
  <div class="stack">
    {#each tracks as track (track.id)}
      <div class="row" class:ruler-row={track.id === 'ruler'} style="--lane:{track.laneColor}; min-height:{track.height}px">
        <div class="row-label">{track.label}</div>
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <div
          class="lane"
          class:axis-lane={track.id === 'ruler'}
          role="button"
          tabindex="0"
          onclick={(e) => seekFromEvent(e, e.currentTarget)}
          onkeydown={(e) => e.key === 'Enter' && onSeek?.(playheadSec)}
        >
          {#if track.id === 'ruler'}
            <div class="axis">
              <div class="baseline"></div>
              {#each minorTicks as t}
                <div class="minor-tick" style="left:{pct(t)}%"></div>
              {/each}
              {#each majorTicks as t}
                <div class="major-tick" style="left:{pct(t)}%">
                  <div class="major-mark"></div>
                  <span class="major-label data">{formatTimelineSec(t)}</span>
                </div>
              {/each}
            </div>
          {:else}
            {#each track.clips as clip (clip.id)}
              <button
                type="button"
                class="clip"
                class:sel={selected === clip.id}
                style="left:{pct(clip.start)}%;width:{Math.max(pct(clip.dur), 1.2)}%;background:{track.clipColor}"
                title={clip.label}
                onclick={(e) => {
                  e.stopPropagation()
                  onSelect?.(clip.id)
                }}
              >
                {clip.label}
              </button>
            {/each}
          {/if}
          <div class="playhead" style="left:{pct(playheadSec)}%"></div>
        </div>
      </div>
    {/each}
  </div>
</div>

<style>
  .tracks {
    overflow: hidden;
    font-size: clamp(9px, 2cqi, 10px);
  }
  .head {
    display: flex;
    justify-content: space-between;
    padding: 4px 10px 6px;
    color: var(--edge);
    flex: 0 0 auto;
    border-bottom: 1px solid rgba(185, 215, 234, 0.4);
  }
  .label {
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 1.2px;
    font-size: 9px;
  }
  .stack {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(72px, 28%) 1fr;
    border-bottom: 1px solid rgba(185, 215, 234, 0.35);
    align-items: stretch;
  }
  .ruler-row {
    border-bottom: 1px solid rgba(100, 109, 120, 0.35);
  }
  .row-label {
    padding: 4px 8px;
    color: var(--lane);
    font-size: 8px;
    font-weight: 500;
    display: flex;
    align-items: center;
    border-right: 2px solid var(--lane);
    background: rgba(255, 255, 255, 0.12);
  }
  .lane {
    position: relative;
    cursor: pointer;
    min-height: 100%;
  }
  .axis-lane {
    background: rgba(255, 255, 255, 0.08);
  }
  .axis {
    position: absolute;
    inset: 0 8px 4px 4px;
  }
  .baseline {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 10px;
    height: 1px;
    background: rgba(100, 109, 120, 0.45);
  }
  .minor-tick {
    position: absolute;
    bottom: 10px;
    width: 1px;
    height: 4px;
    background: rgba(100, 109, 120, 0.3);
    transform: translateX(-50%);
  }
  .major-tick {
    position: absolute;
    bottom: 0;
    transform: translateX(-50%);
    text-align: center;
  }
  .major-mark {
    width: 1px;
    height: 12px;
    background: var(--lane);
    margin: 0 auto 2px;
  }
  .major-label {
    display: block;
    font-size: 8px;
    color: var(--edge);
    white-space: nowrap;
  }
  .clip {
    position: absolute;
    top: 4px;
    bottom: 4px;
    border: 0;
    border-radius: 3px;
    color: var(--ink);
    font-size: inherit;
    font-weight: 500;
    padding: 0 5px;
    overflow: hidden;
    white-space: nowrap;
    cursor: pointer;
  }
  .clip.sel {
    outline: 2px solid var(--ink);
    outline-offset: 1px;
    z-index: 2;
  }
  .playhead {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 2px;
    background: var(--accent-coral);
    pointer-events: none;
    z-index: 3;
  }
</style>
