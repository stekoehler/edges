<script lang="ts">
  import { onMount } from 'svelte'
  import AthletePane from './lib/components/AthletePane.svelte'
  import BuilderPane from './lib/components/BuilderPane.svelte'
  import ProtocolPanel from './lib/components/ProtocolPanel.svelte'
  import CanvasCrossGrid from './lib/components/studio/CanvasCrossGrid.svelte'
  import FloatingPane from './lib/components/studio/FloatingPane.svelte'
  import InfiniteCanvas from './lib/components/studio/InfiniteCanvas.svelte'
  import ProgramMap from './lib/components/studio/ProgramMap.svelte'
  import RinkContextMenu from './lib/components/studio/RinkContextMenu.svelte'
  import RinkSheet from './lib/components/studio/RinkSheet.svelte'
  import TrackTimeline from './lib/components/studio/TrackTimeline.svelte'
  import { loadPackageFile, packProgram, downloadPackage, unpackPackage } from './lib/package/edges'
  import {
    loadPaneLayout,
    savePaneLayout,
    type PaneId,
    type PaneLayout,
  } from './lib/studio/layout'
  import {
    audioUrl,
    clearPlacement,
    currentTime,
    drawMode,
    isPlaying,
    ensureAthleteProfile,
    moveEventStart,
    placementGhost,
    program,
    selectedId,
    setPackage,
  } from './lib/store'
  import type { ProgramDocument } from './lib/types'

  const RINK_SCALE = 14

  let doc = $state<ProgramDocument | null>(null)
  let time = $state(0)
  let sel = $state<string | null>(null)
  let audioSrc = $state<string | null>(null)
  let playing = $state(false)
  let drawing = $state(false)
  let placing = $state(false)
  let placeLabel = $state('')
  let audioEl: HTMLAudioElement | undefined = $state()
  let studioEl: HTMLDivElement | undefined = $state()
  let panes = $state<PaneLayout>(loadPaneLayout(1200, 800))

  program.subscribe((v) => {
    doc = v
  })
  currentTime.subscribe((v) => {
    time = v
  })
  selectedId.subscribe((v) => {
    sel = v
  })
  audioUrl.subscribe((v) => {
    audioSrc = v
  })
  isPlaying.subscribe((v) => {
    playing = v
  })
  drawMode.subscribe((v) => {
    drawing = v
  })
  placementGhost.subscribe((v) => {
    placing = !!v
    placeLabel = v?.payload.code ?? ''
  })

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && placing) clearPlacement()
  }

  function refreshLayout() {
    if (!studioEl) return
    panes = loadPaneLayout(studioEl.clientWidth, studioEl.clientHeight)
  }

  function movePane(id: PaneId, x: number, y: number) {
    panes = { ...panes, [id]: { ...panes[id], x, y } }
    savePaneLayout(panes)
  }

  function resizePane(id: PaneId, w: number, h: number) {
    panes = { ...panes, [id]: { ...panes[id], w, h } }
    savePaneLayout(panes)
  }

  onMount(() => {
    refreshLayout()
    const ro = new ResizeObserver(refreshLayout)
    if (studioEl) ro.observe(studioEl)

    void (async () => {
      try {
        const res = await fetch('/demo/example.junior-ladies-sp.edges')
        if (res.ok) {
          const buf = new Uint8Array(await res.arrayBuffer())
          setPackage(await unpackPackage(buf))
        }
      } catch {
        /* demo optional */
      }
      await ensureAthleteProfile()
    })()

    return () => ro.disconnect()
  })

  function onOpen() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.edges,application/zip'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      const pkg = await loadPackageFile(file)
      setPackage(pkg)
    }
    input.click()
  }

  async function onShare() {
    if (!doc) return
    let audioBytes: Uint8Array | undefined
    if (audioSrc) {
      audioBytes = new Uint8Array(await (await fetch(audioSrc)).arrayBuffer())
    }
    const blob = await packProgram(doc, audioBytes)
    const title = doc.meta?.title?.replace(/\s+/g, '-').toLowerCase() ?? 'program'
    downloadPackage(blob, `${title}.edges`)
  }

  function togglePlay() {
    if (!audioEl) return
    if (playing) {
      audioEl.pause()
      isPlaying.set(false)
    } else {
      audioEl.play()
      isPlaying.set(true)
    }
  }

  function onTimeUpdate() {
    if (!audioEl) return
    currentTime.set(audioEl.currentTime)
  }

  function seek(sec: number) {
    currentTime.set(sec)
    if (audioEl) audioEl.currentTime = sec
  }

  function select(id: string) {
    selectedId.set(id)
  }
</script>

<svelte:window onkeydown={onKeydown} />

<div class="app">
  <header class="topbar">
    <div class="brand">EDGES</div>
    <div class="file data">
      {#if placing}
        <span class="place-hint">Drag {placeLabel} on rink to position · Esc to cancel</span>
      {:else}
        {doc?.meta?.title ?? 'No program open'}
      {/if}
    </div>
    <div class="actions">
      <button type="button" onclick={onOpen}>Open .edges</button>
      <button type="button" onclick={onShare} disabled={!doc}>Share .edges</button>
      <button type="button" onclick={togglePlay} disabled={!audioSrc}>
        {playing ? 'Pause' : 'Play'}
      </button>
      <button
        type="button"
        class:active={drawing}
        onclick={() => drawMode.update((v) => !v)}
        disabled={!sel}
        title="Add path points to selected event"
      >
        Draw path
      </button>
    </div>
  </header>

  {#if doc}
    {@const programDoc = doc}
    <div class="studio" bind:this={studioEl}>
      <InfiniteCanvas>
        {#snippet children()}
          <div class="rink-stack">
            <div class="rink-origin">
              <CanvasCrossGrid scale={RINK_SCALE} />
              <RinkSheet scale={RINK_SCALE} />
              <ProgramMap
                doc={programDoc}
                scale={RINK_SCALE}
                selected={sel}
                drawMode={drawing}
                onSelect={select}
              />
            </div>
          </div>
        {/snippet}
      </InfiniteCanvas>

      <FloatingPane
        title="Timeline"
        x={panes.timeline.x}
        y={panes.timeline.y}
        w={panes.timeline.w}
        h={panes.timeline.h}
        zIndex={20}
        onMove={(x, y) => movePane('timeline', x, y)}
        onResize={(w, h) => resizePane('timeline', w, h)}
      >
        <TrackTimeline
          doc={programDoc}
          playheadSec={time}
          selected={sel}
          onSelect={select}
          onSeek={seek}
          onMoveEvent={moveEventStart}
        />
      </FloatingPane>

      <FloatingPane
        title="Protocol"
        x={panes.protocol.x}
        y={panes.protocol.y}
        w={panes.protocol.w}
        h={panes.protocol.h}
        zIndex={21}
        onMove={(x, y) => movePane('protocol', x, y)}
        onResize={(w, h) => resizePane('protocol', w, h)}
      >
        <ProtocolPanel doc={programDoc} selected={sel} onSelect={select} />
      </FloatingPane>

      <FloatingPane
        title="Athlete"
        x={panes.athlete.x}
        y={panes.athlete.y}
        w={panes.athlete.w}
        h={panes.athlete.h}
        zIndex={19}
        onMove={(x, y) => movePane('athlete', x, y)}
        onResize={(w, h) => resizePane('athlete', w, h)}
      >
        <AthletePane selected={sel} />
      </FloatingPane>

      <FloatingPane
        title="Design"
        x={panes.builder.x}
        y={panes.builder.y}
        w={panes.builder.w}
        h={panes.builder.h}
        zIndex={18}
        onMove={(x, y) => movePane('builder', x, y)}
        onResize={(w, h) => resizePane('builder', w, h)}
      >
        <BuilderPane selected={sel} />
      </FloatingPane>

      <RinkContextMenu />
    </div>
    {#if audioSrc}
      <audio
        bind:this={audioEl}
        src={audioSrc}
        ontimeupdate={onTimeUpdate}
        onended={() => isPlaying.set(false)}
      ></audio>
    {/if}
  {:else}
    <div class="welcome">
      <h1>EDGES</h1>
      <p>Open a <code>.edges</code> package to view or edit a program.</p>
      <button type="button" onclick={onOpen}>Open .edges</button>
    </div>
  {/if}
</div>

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
  }
  .topbar {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 10px 18px;
    border-bottom: 1px solid rgba(185, 215, 234, 0.5);
    background: rgba(255, 255, 255, 0.14);
    backdrop-filter: blur(18px) saturate(1.35);
    -webkit-backdrop-filter: blur(18px) saturate(1.35);
    box-shadow: 0 1px 0 rgba(255, 255, 255, 0.85) inset;
    z-index: 100;
    position: relative;
  }
  .brand {
    font-weight: 500;
    letter-spacing: 2.5px;
    font-size: 14px;
  }
  .file {
    color: var(--edge);
    font-size: 11px;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .place-hint {
    color: var(--accent);
    font-weight: 500;
  }
  .actions {
    display: flex;
    gap: 8px;
  }
  .actions button {
    border: 1px solid rgba(185, 215, 234, 0.65);
    background: rgba(255, 255, 255, 0.45);
    padding: 6px 12px;
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.4px;
    color: var(--ink);
  }
  .actions button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .actions button.active {
    background: var(--accent);
    color: var(--palette-100);
    border-color: var(--accent);
  }
  .studio {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .studio :global(.rink-stack) {
    position: relative;
  }
  .studio :global(.rink-origin) {
    position: relative;
    width: calc(60 * 14px);
    height: calc(30 * 14px);
  }
  .studio :global(.rink-origin .sheet),
  .studio :global(.rink-origin .map) {
    position: absolute;
    left: 0;
    top: 0;
  }
  .welcome {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    color: var(--edge);
  }
  .welcome h1 {
    font-size: 28px;
    letter-spacing: 4px;
    color: var(--ink);
  }
  .welcome button {
    margin-top: 8px;
    padding: 10px 20px;
    border: 1px solid var(--frost);
    background: var(--ice-deep);
  }
</style>
