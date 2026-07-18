<script lang="ts">
  import { onMount } from 'svelte'
  import { get } from 'svelte/store'
  import AthletePane from './lib/components/AthletePane.svelte'
  import BuilderPane from './lib/components/BuilderPane.svelte'
  import ProtocolPanel from './lib/components/ProtocolPanel.svelte'
  import InfiniteCanvas from './lib/components/studio/InfiniteCanvas.svelte'
  import PathDrawHud from './lib/components/studio/PathDrawHud.svelte'
  import RinkStage from './lib/components/studio/RinkStage.svelte'
  import RinkContextMenu from './lib/components/studio/RinkContextMenu.svelte'
  import ChapterContextMenu from './lib/components/studio/ChapterContextMenu.svelte'
  import AnnotationContextMenu from './lib/components/studio/AnnotationContextMenu.svelte'
  import RosterSuccessRateMenu from './lib/components/athlete/RosterSuccessRateMenu.svelte'
  import TrackTimeline from './lib/components/studio/TrackTimeline.svelte'
  import FloatingPane from './lib/components/studio/FloatingPane.svelte'
  import ExportControls from './lib/components/studio/ExportControls.svelte'
  import MusicControls from './lib/components/studio/MusicControls.svelte'
  import MusicBeatPanel from './lib/components/studio/MusicBeatPanel.svelte'
  import VersionHistoryPanel from './lib/components/studio/VersionHistoryPanel.svelte'
  import {
    loadPackageFile,
    resolveLoadedPackageAudio,
    unpackPackage,
    workspaceLoadedPackage,
  } from './lib/package/edges'
  import {
    autosaveAt,
    autosaveStatus,
    checkpointVersion,
    formatVersionWhen,
    initDocumentAutosave,
    loadWorkspaceSnapshot,
  } from './lib/studio/documentAutosave'
  import {
    DEFAULT_PANE_STACK,
    focusPaneStack,
    loadPaneLayout,
    paneZIndex,
    savePaneLayout,
    snapGuidesForPane,
    snapGuidesForPaneResize,
    snapPaneRect,
    snapPaneResize,
    type PaneId,
    type PaneLayout,
    type SnapGuide,
  } from './lib/studio/layout'
  import {
    audioUrl,
    beginPathDrawSession,
    activeChapter,
    canRedo,
    canUndo,
    cancelPathDrawSession,
    clearIce,
    clearProgram,
    clearPlacement,
    copyEvent,
    currentTime,
    deleteEvent,
    deselectAll,
    duplicateEvent,
    drawMode,
    isPlaying,
    ensureAthleteProfile,
    moveEventStart,
    nextInsertSec,
    pasteEvent,
    pathDrawSession,
    placementGhost,
    placementNotice,
    placementPhysicsHint,
    program,
    getLoadedAudioMime,
    loaded,
    redo,
    selectedId,
    selectedAnnotationId,
    setPackage,
    setProgramTitle,
    timelineNotice,
    undo,
    updateProgram,
  } from './lib/store'
  import type { ProgramDocument } from './lib/types'
  import { physicsHintClass, type PlacementPhysicsHint } from './lib/studio/placementPhysics'

  let doc = $state<ProgramDocument | null>(null)
  let time = $state(0)
  let sel = $state<string | null>(null)
  let audioSrc = $state<string | null>(null)
  let playing = $state(false)
  let drawing = $state(false)
  let pathDrawing = $state(false)
  let pathDrawLabel = $state('')
  let placing = $state(false)
  let placeLabel = $state('')
  let audioEl: HTMLAudioElement | undefined = $state()
  let studioEl: HTMLDivElement | undefined = $state()
  let panes = $state<PaneLayout>(loadPaneLayout(1200, 800))
  let studioSize = $state({ w: 0, h: 0 })
  let studioLayoutReady = false
  let paneStack = $state<PaneId[]>([...DEFAULT_PANE_STACK])
  let snapGuides = $state<SnapGuide[]>([])
  let undoOk = $state(false)
  let redoOk = $state(false)
  let chapterView = $state<import('./lib/types').ProgramChapter | null>(null)
  let versionsOpen = $state(false)
  let saveStatus = $state<'idle' | 'saving' | 'saved' | 'error'>('idle')
  let saveAt = $state<number | null>(null)
  let shareMessage = $state<string | null>(null)
  let shareError = $state<string | null>(null)
  let placementMsg = $state<string | null>(null)
  let timelineMsg = $state<string | null>(null)
  let insertAt = $state(0)
  let physicsHint = $state<PlacementPhysicsHint | null>(null)
  let editingTitle = $state(false)
  let titleDraft = $state('')
  let titleInput = $state<HTMLInputElement | undefined>()
  let musicBeatOpen = $state(false)
  let scrubbing = $state(false)

  $effect(() => {
    if (editingTitle && titleInput) {
      titleInput.focus()
      titleInput.select()
    }
  })

  activeChapter.subscribe((v) => {
    chapterView = v
  })

  canUndo.subscribe((v) => {
    undoOk = v
  })
  canRedo.subscribe((v) => {
    redoOk = v
  })

  autosaveStatus.subscribe((v) => {
    saveStatus = v
  })
  autosaveAt.subscribe((v) => {
    saveAt = v
  })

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
  pathDrawSession.subscribe((v) => {
    pathDrawing = !!v
    pathDrawLabel = v?.eventLabel ?? ''
  })
  placementGhost.subscribe((v) => {
    placing = !!v
    if (!v) {
      placeLabel = ''
      return
    }
    if (v.payload) {
      placeLabel = v.payload.code
      return
    }
    const ev = doc?.events.find((e) => e.id === v.existingEventId)
    placeLabel = ev?.element?.code ?? ev?.label ?? 'element'
  })
  placementNotice.subscribe((v) => {
    placementMsg = v
  })
  timelineNotice.subscribe((v) => {
    timelineMsg = v
  })
  nextInsertSec.subscribe((v) => {
    insertAt = v
  })
  placementPhysicsHint.subscribe((v) => {
    physicsHint = v
  })

  function onClearProgram() {
    if (!doc) return
    const n = doc.events.filter((e) => e.kind === 'element' && e.element).length
    if (
      n > 0 &&
      !window.confirm(
        `Remove all ${n} element(s) from the timeline, rink, and protocol? Undo or Versions can recover earlier states.`,
      )
    ) {
      return
    }
    clearProgram()
  }

  function onKeydown(e: KeyboardEvent) {
    const tag = (e.target as HTMLElement)?.tagName
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'

    if (e.key === 'Escape') {
      if (editingTitle) return
      if (pathDrawing) {
        cancelPathDrawSession()
        return
      }
      if (placing) clearPlacement()
      else deselectAll()
      return
    }

    if (typing || !doc) return
    const meta = e.metaKey || e.ctrlKey

    if (meta && e.key === 'z' && !e.shiftKey) {
      e.preventDefault()
      undo()
      return
    }
    if (meta && e.key === 'z' && e.shiftKey) {
      e.preventDefault()
      redo()
      return
    }
    if (meta && e.key === 'y') {
      e.preventDefault()
      redo()
      return
    }

    if (meta && e.key === 'c' && sel) {
      e.preventDefault()
      copyEvent(sel)
      return
    }
    if (meta && e.key === 'v') {
      e.preventDefault()
      pasteEvent(undefined, time)
      return
    }
    if (meta && e.key === 'd' && sel) {
      e.preventDefault()
      duplicateEvent(sel)
      return
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel) {
      e.preventDefault()
      deleteEvent(sel)
    }
  }

  function togglePathDraw() {
    if (pathDrawing) {
      cancelPathDrawSession()
      return
    }
    if (sel) beginPathDrawSession(sel)
  }

  function syncStudioSize() {
    if (!studioEl) return false
    const w = studioEl.clientWidth
    const h = studioEl.clientHeight
    if (w < 1 || h < 1) return false
    studioSize = { w, h }
    return true
  }

  /** Studio mounts inside `{#if doc}` — measure when it appears, not only onMount. */
  $effect(() => {
    if (!studioEl || !doc) return
    const measure = () => {
      if (!syncStudioSize()) return
      if (!studioLayoutReady) {
        panes = loadPaneLayout(studioSize.w, studioSize.h)
        studioLayoutReady = true
      }
      snapGuides = []
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(studioEl)
    return () => ro.disconnect()
  })

  function focusPane(id: PaneId) {
    paneStack = focusPaneStack(paneStack, id)
  }

  function paneZ(id: PaneId) {
    return paneZIndex(paneStack, id)
  }

  function dragPane(id: PaneId, x: number, y: number) {
    if (studioSize.w < 1) return
    const rect = { ...panes[id], x, y }
    panes = { ...panes, [id]: rect }
    snapGuides = snapGuidesForPane(rect, panes, id, studioSize.w, studioSize.h)
  }

  function releasePane(id: PaneId, x: number, y: number) {
    snapGuides = []
    const snapped = snapPaneRect({ ...panes[id], x, y }, panes, id, studioSize.w, studioSize.h)
    panes = { ...panes, [id]: snapped }
    savePaneLayout(panes)
  }

  function dragResizePane(id: PaneId, w: number, h: number) {
    const rect = { ...panes[id], w, h }
    panes = { ...panes, [id]: rect }
    snapGuides = snapGuidesForPaneResize(rect, panes, id, studioSize.w, studioSize.h)
  }

  function releaseResizePane(id: PaneId, w: number, h: number) {
    snapGuides = []
    const snapped = snapPaneResize({ ...panes[id], w, h }, panes, id, studioSize.w, studioSize.h)
    panes = { ...panes, [id]: snapped }
    savePaneLayout(panes)
  }

  onMount(() => {
    const stopAutosave = initDocumentAutosave(
      program,
      () => get(loaded)?.audioBlob ?? null,
      () => get(program)?.music?.sourceLabel ?? get(program)?.meta?.title,
      () => getLoadedAudioMime(),
    )

    void (async () => {
      const loadDemoProgram = async (): Promise<boolean> => {
        try {
          const edges = await fetch('/demo/example.junior-ladies-sp.edges')
          if (edges.ok) {
            const buf = new Uint8Array(await edges.arrayBuffer())
            setPackage(await resolveLoadedPackageAudio(await unpackPackage(buf)))
            return true
          }
        } catch {
          /* optional */
        }
        try {
          const json = await fetch('/demo/example.junior-ladies-sp.json')
          if (json.ok) {
            const program = (await json.json()) as ProgramDocument
            setPackage(await workspaceLoadedPackage(program), { checkpointLabel: false })
            return true
          }
        } catch {
          /* optional */
        }
        return false
      }

      try {
        const ws = await loadWorkspaceSnapshot()
        if (ws?.program) {
          setPackage(await workspaceLoadedPackage(ws.program, ws.audio), { checkpointLabel: false })
          await ensureAthleteProfile()
          return
        }
        await loadDemoProgram()
      } catch {
        await loadDemoProgram()
      }
      await ensureAthleteProfile()
    })()

    return () => {
      stopAutosave()
    }
  })

  function onOpen() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.edges,application/zip'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      const current = get(program)
      if (current) await checkpointVersion(current, 'Before open')
      const pkg = await loadPackageFile(file)
      setPackage(pkg, { checkpointLabel: `Opened ${file.name}` })
    }
    input.click()
  }

  function onExportStatus(text: string | null, kind: 'info' | 'error' = 'info') {
    if (!text) {
      shareMessage = null
      shareError = null
      return
    }
    if (kind === 'error') {
      shareError = text
      shareMessage = null
    } else {
      shareMessage = text
      shareError = null
    }
  }

  function togglePlay() {
    if (!audioEl) return
    if (playing) {
      audioEl.pause()
      isPlaying.set(false)
    } else {
      const audDur = audioEl.duration
      if (Number.isFinite(audDur) && audDur > 0) {
        audioEl.currentTime = Math.min(time, Math.max(0, audDur - 0.001))
      }
      audioEl.play()
      isPlaying.set(true)
    }
  }

  function onTimeUpdate() {
    if (!audioEl || !playing || scrubbing) return
    currentTime.set(audioEl.currentTime)
  }

  function onAudioLoadedMetadata() {
    if (!audioEl || !doc) return
    const audDur = audioEl.duration
    if (!Number.isFinite(audDur) || audDur <= 0) return
    const docDur = doc.music.durationSec
    if (Math.abs(audDur - docDur) > 0.1) {
      const nextDur = Math.round(audDur * 1000) / 1000
      updateProgram(
        (d) => ({
          ...d,
          music: { ...d.music, durationSec: nextDur },
        }),
        { recordHistory: true },
      )
      const t = get(currentTime)
      if (t > nextDur) currentTime.set(nextDur)
    }
  }

  function seek(sec: number) {
    const max = doc?.music.durationSec ?? sec
    const t = Math.max(0, Math.min(max, sec))
    scrubbing = true
    currentTime.set(t)
    if (audioEl) {
      const audDur = audioEl.duration
      if (Number.isFinite(audDur) && audDur > 0) {
        audioEl.currentTime = Math.min(t, Math.max(0, audDur - 0.001))
      } else {
        audioEl.currentTime = t
      }
    }
    window.setTimeout(() => {
      scrubbing = false
    }, 50)
  }

  function formatTransportTime(sec: number): string {
    const m = Math.floor(sec / 60)
    const s = Math.floor(sec % 60)
    const d = Math.floor((sec % 1) * 10)
    return `${m}:${s.toString().padStart(2, '0')}.${d}`
  }

  function select(id: string) {
    selectedAnnotationId.set(null)
    selectedId.set(id)
  }

  function moveEventTime(id: string, startSec: number) {
    moveEventStart(id, startSec, { recordHistory: false, silent: true })
  }

  function beginTitleEdit() {
    if (!doc) return
    titleDraft = doc.meta?.title ?? 'Untitled program'
    editingTitle = true
  }

  function commitTitleEdit() {
    if (!editingTitle) return
    editingTitle = false
    setProgramTitle(titleDraft)
  }

  function cancelTitleEdit() {
    editingTitle = false
    titleDraft = doc?.meta?.title ?? ''
  }

  function onTitleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault()
      commitTitleEdit()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      cancelTitleEdit()
    }
  }
</script>

<svelte:window onkeydown={onKeydown} />

<div class="app">
  <header class="topbar">
    <div class="brand">EDGES</div>
    <div class="file data">
      {#if placing}
        <span class="place-hint">
          Drag {placeLabel} on rink to position · Esc to cancel
          {#if physicsHint}
            <span class="physics-inline {physicsHintClass(physicsHint.severity)}">
              · {physicsHint.message}
            </span>
          {/if}
        </span>
      {:else if pathDrawing}
        <span class="place-hint">Drawing path for {pathDrawLabel} · Esc to cancel</span>
      {:else if placementMsg}
        <span class="place-hint">{placementMsg}</span>
      {:else if timelineMsg}
        <span class="place-hint warn">{timelineMsg}</span>
      {:else if shareMessage}
        <span class="place-hint">{shareMessage}</span>
      {:else if shareError}
        <span class="place-hint warn">{shareError}</span>
      {:else if chapterView}
        <span class="place-hint">Chapter · {chapterView.label} ({chapterView.startSec.toFixed(0)}–{chapterView.endSec.toFixed(0)}s)</span>
      {:else if editingTitle && doc}
        <input
          bind:this={titleInput}
          class="title-input data"
          bind:value={titleDraft}
          onkeydown={onTitleKeydown}
          onblur={commitTitleEdit}
          aria-label="Program title"
        />
      {:else if doc}
        <button type="button" class="title-btn data" onclick={beginTitleEdit} title="Click to rename">
          {doc.meta?.title ?? 'Untitled program'}
        </button>
        {#if saveStatus === 'saving'}
          <span class="save-hint"> · Saving…</span>
        {:else if saveStatus === 'saved' && saveAt}
          <span class="save-hint"> · Saved {formatVersionWhen(saveAt)}</span>
        {:else if saveStatus === 'error'}
          <span class="save-hint warn"> · Save failed</span>
        {/if}
      {:else}
        No program open
      {/if}
    </div>
    <div class="actions">
      <div class="tool-group">
        <button type="button" disabled={!undoOk} onclick={undo} title="Undo (⌘Z)">Undo</button>
        <button type="button" disabled={!redoOk} onclick={redo} title="Redo (⌘⇧Z)">Redo</button>
      </div>
      <div class="tool-group">
        <button
          type="button"
          disabled={!doc}
          onclick={clearIce}
          title="Remove ice positions and blade paths. Elements stay in protocol and timeline."
        >
          Clear ice
        </button>
        <button
          type="button"
          disabled={!doc}
          onclick={onClearProgram}
          title="Remove all elements from timeline, rink, and protocol. Undo or Versions can recover."
        >
          Clear program
        </button>
        <button type="button" disabled={!sel} onclick={deselectAll} title="Deselect (Esc)">
          Deselect
        </button>
      </div>
      <div class="tool-group">
        <button
          type="button"
          disabled={!doc}
          onclick={() => (versionsOpen = true)}
          title="Browse and restore earlier versions"
        >
          Versions
        </button>
        <button type="button" onclick={onOpen}>Open .edges</button>
        <ExportControls onStatus={onExportStatus} />
        <MusicControls onStatus={onExportStatus} onOpenBeatEditor={() => (musicBeatOpen = true)} />
        {#if doc && audioSrc}
          <span class="transport-time data">
            {formatTransportTime(time)} / {formatTransportTime(doc.music.durationSec)}
          </span>
        {/if}
        <button type="button" onclick={togglePlay} disabled={!audioSrc}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          class:active={pathDrawing}
          onclick={togglePathDraw}
          disabled={!sel}
          title="Draw blade path for selected event (draft until Save)"
        >
          {pathDrawing ? 'Cancel draw' : 'Draw path'}
        </button>
      </div>
    </div>
  </header>

  <VersionHistoryPanel open={versionsOpen} onClose={() => (versionsOpen = false)} />
  <MusicBeatPanel open={musicBeatOpen} onClose={() => (musicBeatOpen = false)} />

  {#if doc}
    {@const programDoc = doc}
    <div class="studio" bind:this={studioEl}>
      <InfiniteCanvas>
        {#snippet children()}
          <RinkStage
            doc={programDoc}
            selected={sel}
            drawMode={drawing}
            playheadSec={time}
            isPlaying={playing}
            onSelect={select}
          />
        {/snippet}
      </InfiniteCanvas>

      <PathDrawHud />

      {#if snapGuides.length}
        <div class="snap-guides" aria-hidden="true">
          {#each snapGuides as guide (guide.axis + guide.value)}
            {#if guide.axis === 'x'}
              <div class="snap-guide v" style="left:{guide.value}px"></div>
            {:else}
              <div class="snap-guide h" style="top:{guide.value}px"></div>
            {/if}
          {/each}
        </div>
      {/if}

      <FloatingPane
        title="Timeline"
        x={panes.timeline.x}
        y={panes.timeline.y}
        w={panes.timeline.w}
        h={panes.timeline.h}
        zIndex={paneZ('timeline')}
        onFocus={() => focusPane('timeline')}
        onMove={(x, y) => dragPane('timeline', x, y)}
        onMoveEnd={(x, y) => releasePane('timeline', x, y)}
        onResize={(w, h) => dragResizePane('timeline', w, h)}
        onResizeEnd={(w, h) => releaseResizePane('timeline', w, h)}
      >
        <TrackTimeline
          doc={programDoc}
          playheadSec={time}
          nextInsertSec={insertAt}
          selected={sel}
          onSelect={select}
          onSeek={seek}
          onMoveEvent={moveEventTime}
        />
      </FloatingPane>

      <FloatingPane
        title="Protocol"
        x={panes.protocol.x}
        y={panes.protocol.y}
        w={panes.protocol.w}
        h={panes.protocol.h}
        zIndex={paneZ('protocol')}
        onFocus={() => focusPane('protocol')}
        onMove={(x, y) => dragPane('protocol', x, y)}
        onMoveEnd={(x, y) => releasePane('protocol', x, y)}
        onResize={(w, h) => dragResizePane('protocol', w, h)}
        onResizeEnd={(w, h) => releaseResizePane('protocol', w, h)}
      >
        <ProtocolPanel doc={programDoc} selected={sel} onSelect={select} />
      </FloatingPane>

      <FloatingPane
        title="Athlete"
        x={panes.athlete.x}
        y={panes.athlete.y}
        w={panes.athlete.w}
        h={panes.athlete.h}
        zIndex={paneZ('athlete')}
        onFocus={() => focusPane('athlete')}
        onMove={(x, y) => dragPane('athlete', x, y)}
        onMoveEnd={(x, y) => releasePane('athlete', x, y)}
        onResize={(w, h) => dragResizePane('athlete', w, h)}
        onResizeEnd={(w, h) => releaseResizePane('athlete', w, h)}
      >
        <AthletePane selected={sel} />
      </FloatingPane>

      <FloatingPane
        title="Design"
        x={panes.builder.x}
        y={panes.builder.y}
        w={panes.builder.w}
        h={panes.builder.h}
        zIndex={paneZ('builder')}
        onFocus={() => focusPane('builder')}
        onMove={(x, y) => dragPane('builder', x, y)}
        onMoveEnd={(x, y) => releasePane('builder', x, y)}
        onResize={(w, h) => dragResizePane('builder', w, h)}
        onResizeEnd={(w, h) => releaseResizePane('builder', w, h)}
      >
        <BuilderPane selected={sel} />
      </FloatingPane>

      <RinkContextMenu />
      <ChapterContextMenu />
      <AnnotationContextMenu />
      <RosterSuccessRateMenu />
    </div>
    {#if audioSrc}
      <audio
        bind:this={audioEl}
        src={audioSrc}
        ontimeupdate={onTimeUpdate}
        onloadedmetadata={onAudioLoadedMetadata}
        ondurationchange={onAudioLoadedMetadata}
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
    display: flex;
    align-items: center;
    gap: 0;
    min-width: 0;
  }
  .title-btn {
    border: none;
    background: none;
    padding: 2px 4px;
    margin: -2px -4px;
    font: inherit;
    color: var(--ink);
    cursor: text;
    border-radius: 3px;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .title-btn:hover {
    background: rgba(118, 159, 205, 0.14);
  }
  .title-input {
    flex: 1;
    min-width: 0;
    max-width: min(420px, 100%);
    padding: 3px 6px;
    border: 1px solid rgba(118, 159, 205, 0.65);
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.85);
    font-size: 11px;
    color: var(--ink);
  }
  .place-hint {
    color: var(--accent);
    font-weight: 500;
  }
  .place-hint.warn {
    color: #9a4500;
  }
  .physics-inline.physics-warn {
    color: #9a4500;
  }
  .physics-inline.physics-block {
    color: #9a2000;
    font-weight: 500;
  }
  .physics-inline.physics-info {
    color: var(--edge);
  }
  .save-hint {
    color: var(--edge);
    font-weight: 400;
  }
  .save-hint.warn {
    color: var(--warn, #c45a00);
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  .tool-group {
    display: flex;
    gap: 6px;
    padding-right: 10px;
    border-right: 1px solid rgba(185, 215, 234, 0.45);
  }
  .tool-group:last-child {
    border-right: none;
    padding-right: 0;
  }
  .actions button,
  .actions :global(.export-controls button) {
    border: 1px solid rgba(185, 215, 234, 0.65);
    background: rgba(255, 255, 255, 0.45);
    padding: 6px 12px;
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.4px;
    color: var(--ink);
  }
  .actions :global(.export-controls) {
    display: inline-flex;
    align-items: center;
    gap: 6px;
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
  .transport-time {
    font-size: 10px;
    opacity: 0.85;
    padding: 0 4px;
    white-space: nowrap;
  }
  .studio {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .snap-guides {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 50;
  }
  .snap-guide {
    position: absolute;
    background: rgba(118, 159, 205, 0.55);
  }
  .snap-guide.v {
    top: 0;
    bottom: 0;
    width: 1px;
  }
  .snap-guide.h {
    left: 0;
    right: 0;
    height: 1px;
  }
  .studio :global(.rink-stack) {
    position: relative;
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
