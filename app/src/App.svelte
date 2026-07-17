<script lang="ts">
  import { onMount } from 'svelte'
  import Inspector from './lib/components/Inspector.svelte'
  import RinkView from './lib/components/RinkView.svelte'
  import ScorePanel from './lib/components/ScorePanel.svelte'
  import Timeline from './lib/components/Timeline.svelte'
  import { loadPackageFile, packProgram, downloadPackage, unpackPackage } from './lib/package/edges'
  import {
    audioUrl,
    currentTime,
    drawMode,
    isPlaying,
    program,
    selectedId,
    setPackage,
  } from './lib/store'
  import type { ProgramEvent } from './lib/types'

  const RINK_LABEL = '60×30m · synchronized projections'

  let doc = $state<import('./lib/types').ProgramDocument | null>(null)
  let time = $state(0)
  let sel = $state<string | null>(null)
  let audioSrc = $state<string | null>(null)
  let playing = $state(false)
  let drawing = $state(false)
  let audioEl: HTMLAudioElement | undefined = $state()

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

  onMount(async () => {
    try {
      const res = await fetch('/demo/example.junior-ladies-sp.edges')
      if (res.ok) {
        const buf = new Uint8Array(await res.arrayBuffer())
        setPackage(await unpackPackage(buf))
      }
    } catch {
      /* demo optional */
    }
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

  const selectedEvent = $derived(
    doc?.events.find((e) => e.id === sel) ?? null,
  ) as ProgramEvent | null
</script>

<div class="app">
  <header class="topbar">
    <div class="brand">EDGES</div>
    <div class="file mono">{doc?.meta?.title ?? 'No program open'}</div>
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
    <main class="main">
      <section class="stage">
        <div class="seclabel">RINK · {RINK_LABEL}</div>
        <div class="rinkwrap">
          <RinkView
            {doc}
            playheadSec={time}
            selected={sel}
            drawMode={drawing}
            onSelect={select}
          />
        </div>
        <Timeline {doc} playheadSec={time} selected={sel} onSelect={select} onSeek={seek} />
      </section>
      <aside class="side">
        <ScorePanel {doc} />
        <Inspector event={selectedEvent} />
      </aside>
    </main>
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
    border-bottom: 1px solid var(--frost);
    background: var(--ice);
  }
  .brand {
    font-weight: 700;
    letter-spacing: 2px;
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
  .actions {
    display: flex;
    gap: 8px;
  }
  .actions button {
    border: 1px solid var(--frost);
    background: var(--ice);
    padding: 6px 12px;
    font-size: 11px;
    letter-spacing: 0.3px;
    color: var(--ink);
  }
  .actions button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .actions button.active {
    background: var(--ink);
    color: var(--ice);
  }
  .main {
    flex: 1;
    display: grid;
    grid-template-columns: 1.55fr 1fr;
    overflow: hidden;
  }
  .stage {
    display: flex;
    flex-direction: column;
    border-right: 1px solid var(--frost);
    overflow: hidden;
  }
  .seclabel {
    font-size: 10px;
    letter-spacing: 1.5px;
    color: var(--edge);
    padding: 7px 14px;
    border-bottom: 1px solid var(--frost);
  }
  .rinkwrap {
    flex: 1;
    min-height: 0;
    padding: 20px;
  }
  .side {
    display: flex;
    flex-direction: column;
    overflow: hidden;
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
