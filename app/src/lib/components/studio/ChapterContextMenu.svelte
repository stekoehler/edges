<script lang="ts">
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import { CHAPTER_MIN_DURATION_SEC } from '../../studio/chapters'
  import { fitContextMenuInViewport } from '../../studio/menuPosition'
  import { studioLayoutContext, type StudioLayoutSnapshot } from '../../studio/studioLayoutContext'
  import { formatTimecodeSec, parseTimecodeSec } from '../../studio/transportTime'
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

  const durationSec = $derived(doc?.music.durationSec ?? 0)
  const spanSec = $derived(chapter ? Math.max(0, chapter.endSec - chapter.startSec) : 0)
  const startMax = $derived(Math.max(0, durationSec - CHAPTER_MIN_DURATION_SEC))
  const endMin = $derived(
    chapter ? chapter.startSec + CHAPTER_MIN_DURATION_SEC : CHAPTER_MIN_DURATION_SEC,
  )

  let menuEl = $state<HTMLDivElement | undefined>()
  let menuPos = $state({ left: 0, top: 0 })
  let layoutSnapshot = $state<StudioLayoutSnapshot | null>(null)

  $effect(() => {
    return studioLayoutContext.subscribe((v) => (layoutSnapshot = v))
  })

  $effect(() => {
    if (menu && menuEl) {
      menuPos = fitContextMenuInViewport(menu.clientX, menu.clientY, menuEl, layoutSnapshot)
    }
  })

  function close() {
    chapterMenu.set(null)
  }

  function onLabelInput(e: Event) {
    if (!chapter) return
    updateChapter(chapter.id, { label: (e.target as HTMLInputElement).value })
  }

  function onStartChange(startSec: number) {
    if (!chapter) return
    const patch: Partial<ProgramChapter> = { startSec }
    if (chapter.endSec < startSec + CHAPTER_MIN_DURATION_SEC) {
      patch.endSec = Math.min(durationSec, startSec + CHAPTER_MIN_DURATION_SEC)
    }
    updateChapter(chapter.id, patch)
  }

  function onEndChange(endSec: number) {
    if (!chapter) return
    updateChapter(chapter.id, { endSec })
  }

  function setStartToPlayhead() {
    if (!chapter) return
    onStartChange(playhead)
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

  function onWindowKeydown(e: KeyboardEvent) {
    if (!menu) return
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
  }
</script>

<svelte:window onclick={close} onkeydown={onWindowKeydown} />

{#if menu && chapter}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    bind:this={menuEl}
    class="menu overlay-shell material-shell-overlay"
    data-surface="overlay"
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
      <label class="name-field">
        <span class="field-label">Name</span>
        <input value={chapter.label} oninput={onLabelInput} />
      </label>

      <div class="time-row">
        <div class="time-field">
          <span class="field-label">Start</span>
          <DecimalStepper
            value={chapter.startSec}
            min={0}
            max={startMax}
            step={0.1}
            editable
            format={formatTimecodeSec}
            parseInput={parseTimecodeSec}
            ariaLabel="Chapter start"
            onChange={onStartChange}
            onManualChange={onStartChange}
          />
        </div>
        <div class="time-field">
          <span class="field-label">End</span>
          <DecimalStepper
            value={chapter.endSec}
            min={endMin}
            max={durationSec}
            step={0.1}
            editable
            format={formatTimecodeSec}
            parseInput={parseTimecodeSec}
            ariaLabel="Chapter end"
            onChange={onEndChange}
            onManualChange={onEndChange}
          />
        </div>
      </div>
    </div>

    <p class="hint data">Span {formatTimecodeSec(spanSec)}</p>

    <div class="sep"></div>

    <button type="button" role="menuitem" onclick={setStartToPlayhead}>
      Start → playhead ({formatTimecodeSec(playhead)})
    </button>
    <button type="button" role="menuitem" onclick={setEndToPlayhead}>
      End → playhead ({formatTimecodeSec(playhead)})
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
    width: 228px;
    padding: 6px 8px 4px;
    --control-height-input: var(--control-height-compact);
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    padding: 2px 2px 6px;
  }
  .head-label {
    font-size: var(--type-md);
    font-weight: 600;
    color: var(--ink);
  }
  .head-kind {
    font-size: var(--type-micro);
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .fields {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 0 2px;
  }
  .field-label {
    display: block;
    font-size: var(--type-micro);
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--edge);
    margin-bottom: 2px;
  }
  .name-field input {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid var(--border-frost);
    background: var(--surface-input-muted);
    padding: 3px 6px;
    font: inherit;
    font-size: var(--type-sm);
    color: var(--ink);
    border-radius: var(--control-radius);
    height: var(--control-height-input);
  }
  .time-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .time-field {
    min-width: 0;
  }
  .menu :global(.decimal-stepper) {
    padding: 0 1px;
  }
  .menu :global(.decimal-stepper .step) {
    width: 12px;
    font-size: var(--type-sm);
  }
  .menu :global(.decimal-stepper .value),
  .menu :global(.decimal-stepper .value-input) {
    font-size: var(--type-micro);
    font-variant-numeric: tabular-nums;
  }
  .hint {
    margin: 6px 2px 0;
    font-size: var(--type-micro);
    color: var(--edge);
    opacity: 0.85;
  }
  .sep {
    height: 1px;
    margin: 6px 2px 4px;
    background: var(--surface-frost);
  }
  button[role='menuitem'] {
    display: block;
    width: 100%;
    text-align: left;
    padding: 6px 8px;
    font-size: var(--type-sm);
    font-weight: 400;
    color: var(--ink);
    background: transparent;
    border: none;
    border-radius: var(--control-radius);
    cursor: pointer;
    font-family: inherit;
  }
  button[role='menuitem']:hover {
    background: var(--hover-accent-subtle);
  }
  button.danger {
    color: var(--status-error);
  }
  button.danger:hover {
    background: var(--status-error-hover);
  }
</style>
