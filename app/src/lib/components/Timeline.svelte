<script lang="ts">
  import type { ProgramDocument } from '../types'

  interface Props {
    doc: ProgramDocument
    playheadSec?: number
    selected?: string | null
    onSelect?: (id: string) => void
    onSeek?: (sec: number) => void
  }

  let { doc, playheadSec = 0, selected = null, onSelect, onSeek }: Props = $props()

  const duration = $derived(doc.music.durationSec)

  function blockClass(kind: string, isElement: boolean): string {
    if (isElement) return 'el jump'
    if (kind === 'theatrical') return 'el theatrical'
    if (kind === 'transition') return 'el transition'
    return 'el other'
  }

  function handleTrackClick(e: MouseEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const pct = (e.clientX - rect.left) / rect.width
    onSeek?.(pct * duration)
  }
</script>

<div class="timeline">
  <div class="seclabel">
    <span>TIMELINE</span>
    <span class="mono">{playheadSec.toFixed(1)}s / {duration}s</span>
  </div>
  <div class="phrases">
    {#each doc.music.phrases ?? [] as ph (ph.id)}
      <div
        class="phrase"
        style="left: {(ph.startSec / duration) * 100}%"
        title={ph.label}
      >
        {ph.label}
      </div>
    {/each}
  </div>
<div
  class="track"
  onclick={handleTrackClick}
  onkeydown={(e) => e.key === 'Enter' && handleTrackClick(e as unknown as MouseEvent)}
  role="button"
  tabindex="0"
>
    {#each doc.events as ev (ev.id)}
      {@const start = ev.time.startSec}
      {@const dur = ev.time.durationSec ?? 1}
      <button
        type="button"
        class="{blockClass(ev.kind, !!(ev.element))} {selected === ev.id ? 'sel' : ''}"
        style="left: {(start / duration) * 100}%; width: {Math.max((dur / duration) * 100, 1.5)}%"
        title={ev.label ?? ev.id}
        onclick={(e) => {
          e.stopPropagation()
          onSelect?.(ev.id)
        }}
      >
        {ev.element?.code ?? ev.kind.slice(0, 3)}
      </button>
    {/each}
    <div class="playhead" style="left: {(playheadSec / duration) * 100}%"></div>
  </div>
</div>

<style>
  .timeline {
    border-top: 1px solid var(--frost);
    background: var(--ice);
  }
  .seclabel {
    display: flex;
    justify-content: space-between;
    padding: 7px 14px;
    font-size: 10px;
    letter-spacing: 1.5px;
    color: var(--edge);
    border-bottom: 1px solid var(--frost);
  }
  .phrases {
    position: relative;
    height: 18px;
    border-bottom: 1px solid var(--frost);
    font-size: 9px;
    color: var(--edge);
  }
  .phrase {
    position: absolute;
    top: 2px;
    white-space: nowrap;
    transform: translateX(-4px);
    opacity: 0.8;
  }
  .track {
    position: relative;
    height: 56px;
    margin: 10px 14px 14px;
    border-top: 1px solid var(--frost);
    border-bottom: 1px solid var(--frost);
    cursor: pointer;
  }
  .el {
    position: absolute;
    top: 10px;
    height: 24px;
    border: 0;
    padding: 0 6px;
    font-size: 10px;
    color: #fff;
    letter-spacing: 0.3px;
    overflow: hidden;
  }
  .el.jump {
    background: var(--jump);
  }
  .el.theatrical {
    background: var(--ember);
  }
  .el.transition {
    background: var(--edge);
  }
  .el.other {
    background: var(--step);
  }
  .el.sel {
    outline: 2px solid var(--ink);
    outline-offset: 1px;
    z-index: 2;
  }
  .playhead {
    position: absolute;
    top: -4px;
    bottom: -4px;
    width: 2px;
    background: var(--ember);
    pointer-events: none;
    z-index: 3;
  }
  .playhead::before {
    content: '';
    position: absolute;
    top: -4px;
    left: -3px;
    width: 8px;
    height: 8px;
    background: var(--ember);
  }
</style>
