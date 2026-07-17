<script lang="ts">
  import { formatTimelineSec, TRACK_LANES } from '../../studio/colors'
  import type { ProgramDocument } from '../../types'

  interface Props {
    doc: ProgramDocument
    playheadSec?: number
    selected?: string | null
    onSelect?: (id: string) => void
    onSeek?: (sec: number) => void
    onMoveEvent?: (id: string, startSec: number) => void
  }

  let {
    doc,
    playheadSec = 0,
    selected = null,
    onSelect,
    onSeek,
    onMoveEvent,
  }: Props = $props()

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

  type Clip = { id: string; start: number; dur: number; label: string }

  type Track = {
    id: keyof typeof TRACK_LANES
    label: string
    laneColor: string
    clipColor: string
    height: number
    draggable: boolean
    clips: Clip[]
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

    const lane = (
      id: keyof typeof TRACK_LANES,
      height: number,
      clips: Clip[],
      draggable = false,
    ) => ({
      id,
      label: TRACK_LANES[id].label,
      laneColor: TRACK_LANES[id].color,
      clipColor: TRACK_LANES[id].clip,
      height,
      draggable,
      clips,
    })

    return [
      lane('ruler', 30, []),
      lane('elements', 26, el, true),
      lane('steps', 22, steps, true),
      lane('music', 24, phraseClips),
      lane('expression', 20, expr),
      lane('theatrical', 18, theat),
    ]
  })

  let dragging = $state<{
    id: string
    laneEl: HTMLElement
    startX: number
    origStart: number
    dur: number
  } | null>(null)

  function pct(sec: number) {
    return (sec / duration) * 100
  }

  function seekFromEvent(e: MouseEvent, trackEl: HTMLElement) {
    if (dragging) return
    const rect = trackEl.getBoundingClientRect()
    const p = (e.clientX - rect.left) / rect.width
    onSeek?.(p * duration)
  }

  function startClipDrag(e: MouseEvent, clip: Clip, laneEl: HTMLElement) {
    if (e.button !== 0 || !onMoveEvent) return
    e.stopPropagation()
    e.preventDefault()
    onSelect?.(clip.id)
    dragging = {
      id: clip.id,
      laneEl,
      startX: e.clientX,
      origStart: clip.start,
      dur: clip.dur,
    }
  }

  function onWindowMove(e: MouseEvent) {
    if (!dragging) return
    const rect = dragging.laneEl.getBoundingClientRect()
    const dt = ((e.clientX - dragging.startX) / rect.width) * duration
    const maxStart = Math.max(0, duration - dragging.dur * 0.25)
    const next = Math.max(0, Math.min(maxStart, dragging.origStart + dt))
    onMoveEvent?.(dragging.id, next)
  }

  function onWindowUp() {
    dragging = null
  }
</script>

<svelte:window onmousemove={onWindowMove} onmouseup={onWindowUp} />

<div class="tracks pane-fill" class:dragging={!!dragging}>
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
              {#if track.draggable}
                <!-- svelte-ignore a11y_no_static_element_interactions -->
                <div
                  class="clip draggable"
                  class:sel={selected === clip.id}
                  class:dragging={dragging?.id === clip.id}
                  style="left:{pct(clip.start)}%;width:{Math.max(pct(clip.dur), 1.2)}%;background:{track.clipColor}"
                  title="{clip.label} — drag to move in time"
                  role="button"
                  tabindex="0"
                  onmousedown={(e) => startClipDrag(e, clip, e.currentTarget.parentElement as HTMLElement)}
                  onkeydown={(e) => e.key === 'Enter' && onSelect?.(clip.id)}
                >
                  {clip.label}
                </div>
              {:else}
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
              {/if}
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
    font-size: 9px;
    display: flex;
    flex-direction: column;
  }
  .tracks.dragging {
    cursor: grabbing;
    user-select: none;
  }
  .stack {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .row {
    display: grid;
    grid-template-columns: 72px 1fr;
    border-bottom: 1px solid rgba(185, 215, 234, 0.35);
    align-items: stretch;
    flex: 0 0 auto;
  }
  .ruler-row {
    border-bottom: 1px solid rgba(100, 109, 120, 0.35);
  }
  .row-label {
    padding: 2px 6px;
    color: var(--lane);
    font-size: 7px;
    font-weight: 500;
    line-height: 1.2;
    display: flex;
    align-items: center;
    border-right: 2px solid var(--lane);
    background: rgba(255, 255, 255, 0.12);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
  .clip.draggable {
    cursor: grab;
  }
  .clip.draggable.dragging {
    cursor: grabbing;
    opacity: 0.92;
    z-index: 4;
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
