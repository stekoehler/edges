<script lang="ts">
  import { fitMenuInViewport } from '../../studio/menuPosition'
  import {
    chapterMenu,
    currentTime,
    deleteChapter,
    program,
    setActiveChapter,
    updateChapter,
  } from '../../store'
  import type { ProgramChapter, ProgramDocument } from '../../types'

  let menu = $state<{ clientX: number; clientY: number; chapterId: string } | null>(null)
  let doc = $state<ProgramDocument | null>(null)
  let playhead = $state(0)

  chapterMenu.subscribe((v) => {
    menu = v
  })
  program.subscribe((v) => {
    doc = v
  })
  currentTime.subscribe((v) => {
    playhead = v
  })

  const chapter = $derived(
    menu?.chapterId && doc
      ? (doc.chapters?.find((c) => c.id === menu!.chapterId) ?? null)
      : null,
  )

  let menuEl = $state<HTMLDivElement | undefined>()
  let menuPos = $state({ left: 0, top: 0 })

  $effect(() => {
    if (menu && menuEl) {
      menuPos = fitMenuInViewport(menu.clientX, menu.clientY, menuEl)
    }
  })

  function close() {
    chapterMenu.set(null)
  }

  function onLabelInput(e: Event) {
    if (!chapter) return
    const label = (e.target as HTMLInputElement).value
    updateChapter(chapter.id, { label })
  }

  function onStartInput(e: Event) {
    if (!chapter) return
    const v = parseFloat((e.target as HTMLInputElement).value)
    if (!Number.isFinite(v)) return
    updateChapter(chapter.id, { startSec: v })
  }

  function onEndInput(e: Event) {
    if (!chapter) return
    const v = parseFloat((e.target as HTMLInputElement).value)
    if (!Number.isFinite(v)) return
    updateChapter(chapter.id, { endSec: v })
  }

  function setStartToPlayhead() {
    if (!chapter) return
    updateChapter(chapter.id, { startSec: playhead })
  }

  function setEndToPlayhead() {
    if (!chapter) return
    updateChapter(chapter.id, { endSec: playhead })
  }

  function focusChapter() {
    if (!chapter) return
    setActiveChapter(chapter.id)
    close()
  }

  function doDelete() {
    if (!chapter) return
    deleteChapter(chapter.id)
    close()
  }
</script>

<svelte:window onclick={close} />

{#if menu && chapter}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    bind:this={menuEl}
    class="menu"
    style="left:{menuPos.left}px;top:{menuPos.top}px"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.stopPropagation()}
    role="menu"
    tabindex="-1"
  >
    <div class="head">
      <span class="head-label">Chapter</span>
      <span class="head-kind">{chapter.id}</span>
    </div>

    <div class="fields">
      <label>
        <span>Name</span>
        <input value={chapter.label} oninput={onLabelInput} />
      </label>
      <label>
        <span>Start</span>
        <input
          class="data"
          type="number"
          step="0.1"
          min="0"
          value={chapter.startSec}
          oninput={onStartInput}
        />
        <span class="unit">s</span>
      </label>
      <label>
        <span>End</span>
        <input
          class="data"
          type="number"
          step="0.1"
          min="0"
          value={chapter.endSec}
          oninput={onEndInput}
        />
        <span class="unit">s</span>
      </label>
    </div>

    <div class="sep"></div>

    <button type="button" role="menuitem" onclick={setStartToPlayhead}>
      Start → playhead ({playhead.toFixed(1)}s)
    </button>
    <button type="button" role="menuitem" onclick={setEndToPlayhead}>
      End → playhead ({playhead.toFixed(1)}s)
    </button>
    <button type="button" role="menuitem" onclick={focusChapter}>Focus this chapter</button>

    <div class="sep"></div>

    <button type="button" role="menuitem" class="danger" onclick={doDelete}>Delete chapter</button>
  </div>
{/if}

<style>
  .menu {
    position: fixed;
    z-index: 200;
    min-width: 200px;
    max-width: 240px;
    padding: 4px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.94);
    backdrop-filter: blur(16px);
    border: 1px solid rgba(185, 215, 234, 0.55);
    box-shadow: 0 12px 32px rgba(46, 74, 99, 0.18);
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    padding: 6px 8px 4px;
  }
  .head-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--ink);
  }
  .head-kind {
    font-size: 8px;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .fields {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 4px 8px 6px;
  }
  .fields label {
    display: grid;
    grid-template-columns: 42px minmax(0, 1fr) auto;
    align-items: center;
    gap: 6px;
    font-size: 9px;
    color: var(--edge);
    min-width: 0;
  }
  .fields input {
    width: 100%;
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
    padding: 4px 6px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.5);
    border-radius: 4px;
    font-size: 11px;
    color: var(--ink);
  }
  .unit {
    font-size: 9px;
    color: var(--edge);
  }
  .sep {
    height: 1px;
    margin: 4px 6px;
    background: rgba(185, 215, 234, 0.45);
  }
  button {
    display: block;
    width: 100%;
    text-align: left;
    padding: 8px 10px;
    font-size: 11px;
    font-weight: 400;
    color: var(--ink);
    background: transparent;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  button:hover {
    background: rgba(118, 159, 205, 0.15);
  }
  button.danger {
    color: #b42318;
  }
  button.danger:hover {
    background: rgba(248, 52, 70, 0.1);
  }
</style>
