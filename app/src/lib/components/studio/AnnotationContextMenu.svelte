<script lang="ts">
  import { annotationAtSec } from '../../studio/annotations'
  import { fitMenuInViewport } from '../../studio/menuPosition'
  import {
    annotationMenu,
    currentTime,
    deleteAnnotation,
    program,
    updateAnnotation,
  } from '../../store'
  import type { ProgramDocument } from '../../types'

  let menu = $state<{ clientX: number; clientY: number; annotationId: string } | null>(null)
  let doc = $state<ProgramDocument | null>(null)
  let playhead = $state(0)

  annotationMenu.subscribe((v) => {
    menu = v
  })
  program.subscribe((v) => {
    doc = v
  })
  currentTime.subscribe((v) => {
    playhead = v
  })

  const annotation = $derived(
    menu?.annotationId && doc
      ? (doc.annotations?.find((a) => a.id === menu!.annotationId) ?? null)
      : null,
  )

  const atSec = $derived(
    annotation && doc ? annotationAtSec(annotation, doc.events, doc.music.phrases) : 0,
  )

  let menuEl = $state<HTMLDivElement | undefined>()
  let menuPos = $state({ left: 0, top: 0 })

  $effect(() => {
    if (menu && menuEl) {
      menuPos = fitMenuInViewport(menu.clientX, menu.clientY, menuEl)
    }
  })

  function close() {
    annotationMenu.set(null)
  }

  function onBodyInput(e: Event) {
    if (!annotation) return
    updateAnnotation(annotation.id, { body: (e.target as HTMLTextAreaElement).value })
  }

  function onAtSecInput(e: Event) {
    if (!annotation) return
    const v = parseFloat((e.target as HTMLInputElement).value)
    if (!Number.isFinite(v)) return
    updateAnnotation(annotation.id, { atSec: v })
  }

  function setTimeToPlayhead() {
    if (!annotation) return
    updateAnnotation(annotation.id, { atSec: playhead })
  }

  function doDelete() {
    if (!annotation) return
    deleteAnnotation(annotation.id)
    close()
  }
</script>

<svelte:window onclick={close} />

{#if menu && annotation}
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
      <span class="head-label">Note</span>
    </div>

    <div class="fields">
      <label class="body-field">
        <span>Text</span>
        <textarea rows="4" value={annotation.body} oninput={onBodyInput}></textarea>
      </label>
      <label>
        <span>At</span>
        <input class="data" type="number" step="0.1" min="0" value={atSec} oninput={onAtSecInput} />
        <span class="unit">s</span>
      </label>
    </div>

    {#if annotation.anchor.eventId && doc}
      {@const linked = doc.events.find((e) => e.id === annotation.anchor.eventId)}
      <p class="meta">
        Linked to {linked?.element?.code ?? linked?.label ?? annotation.anchor.eventId}
      </p>
    {/if}
    {#if annotation.mediaRef}
      <p class="meta media">{annotation.mediaRef}</p>
    {/if}

    <div class="sep"></div>

    <button type="button" role="menuitem" onclick={setTimeToPlayhead}>
      Time → playhead ({playhead.toFixed(1)}s)
    </button>

    <div class="sep"></div>

    <button type="button" role="menuitem" class="danger" onclick={doDelete}>Delete note</button>
  </div>
{/if}

<style>
  .menu {
    position: fixed;
    z-index: 200;
    min-width: 240px;
    max-width: 320px;
    padding: 4px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.94);
    backdrop-filter: blur(16px);
    border: 1px solid rgba(185, 215, 234, 0.55);
    box-shadow: 0 12px 32px rgba(46, 74, 99, 0.18);
  }
  .head {
    padding: 6px 8px 4px;
  }
  .head-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--ink);
  }
  .fields {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 4px 8px 6px;
  }
  .fields label {
    display: grid;
    grid-template-columns: 42px 1fr auto;
    align-items: start;
    gap: 6px;
    font-size: 9px;
    color: var(--edge);
  }
  .body-field {
    grid-template-columns: 1fr;
  }
  .body-field span {
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  textarea,
  .fields input {
    padding: 4px 6px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.5);
    border-radius: 4px;
    font-size: 11px;
    color: var(--ink);
    font-family: inherit;
    line-height: 1.35;
    resize: vertical;
    min-height: 72px;
  }
  .fields label:not(.body-field) {
    align-items: center;
  }
  .fields label:not(.body-field) input {
    min-height: 0;
  }
  .unit {
    font-size: 9px;
    color: var(--edge);
  }
  .meta {
    margin: 0 8px 4px;
    font-size: 9px;
    color: var(--edge);
    line-height: 1.35;
  }
  .meta.media {
    font-family: ui-monospace, monospace;
    font-size: 8px;
    word-break: break-all;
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
