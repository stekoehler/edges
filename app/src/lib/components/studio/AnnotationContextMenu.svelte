<script lang="ts">
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import {
    annotationAtSec,
    annotationEndSec,
    ANNOTATION_MIN_DURATION_SEC,
  } from '../../studio/annotations'
  import { fitContextMenuInViewport } from '../../studio/menuPosition'
  import { studioLayoutContext, type StudioLayoutSnapshot } from '../../studio/studioLayoutContext'
  import { formatTimecodeSec, parseTimecodeSec } from '../../studio/transportTime'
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

  const durationSec = $derived(doc?.music.durationSec ?? 0)
  const atSec = $derived(
    annotation && doc ? annotationAtSec(annotation, doc.events, doc.music.phrases) : 0,
  )
  const endSec = $derived(
    annotation && doc ? annotationEndSec(annotation, doc.events, doc.music.phrases) : 0,
  )
  const spanSec = $derived(Math.max(0, endSec - atSec))
  const startMax = $derived(Math.max(0, durationSec - ANNOTATION_MIN_DURATION_SEC))
  const endMin = $derived(atSec + ANNOTATION_MIN_DURATION_SEC)

  let menuEl = $state<HTMLDivElement | undefined>()
  let textareaEl = $state<HTMLTextAreaElement | undefined>()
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

  $effect(() => {
    if (menu && doc && !annotation) {
      close()
    }
  })

  $effect(() => {
    if (!menu || !annotation || !textareaEl) return
    queueMicrotask(() => textareaEl?.focus())
  })

  function close() {
    annotationMenu.set(null)
  }

  function onBodyInput(e: Event) {
    if (!annotation) return
    updateAnnotation(
      annotation.id,
      { body: (e.target as HTMLTextAreaElement).value },
      { recordHistory: false },
    )
  }

  function onStartChange(startSec: number) {
    if (!annotation || !doc) return
    const patch: { atSec: number; endSec?: number } = { atSec: startSec }
    const curEnd = annotationEndSec(annotation, doc.events, doc.music.phrases)
    if (curEnd < startSec + ANNOTATION_MIN_DURATION_SEC) {
      patch.endSec = Math.min(durationSec, startSec + ANNOTATION_MIN_DURATION_SEC)
    }
    updateAnnotation(annotation.id, patch, { recordHistory: false })
  }

  function onEndChange(end: number) {
    if (!annotation) return
    updateAnnotation(annotation.id, { endSec: end }, { recordHistory: false })
  }

  function setStartToPlayhead() {
    if (!annotation) return
    onStartChange(playhead)
  }

  function setEndToPlayhead() {
    if (!annotation) return
    updateAnnotation(annotation.id, { endSec: playhead }, { recordHistory: false })
  }

  function doDelete() {
    if (!annotation) return
    deleteAnnotation(annotation.id)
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

{#if menu && annotation && doc}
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
      <span class="head-label">Note</span>
      <span class="head-kind">{annotation.id}</span>
    </div>

    <div class="fields">
      <label class="body-field">
        <span class="field-label">Text</span>
        <textarea
          bind:this={textareaEl}
          rows="3"
          value={annotation.body}
          oninput={onBodyInput}
        ></textarea>
      </label>

      <div class="time-row">
        <div class="time-field">
          <span class="field-label">Start</span>
          <DecimalStepper
            value={atSec}
            min={0}
            max={startMax}
            step={0.1}
            editable
            format={formatTimecodeSec}
            parseInput={parseTimecodeSec}
            ariaLabel="Note start"
            onChange={onStartChange}
            onManualChange={onStartChange}
          />
        </div>
        <div class="time-field">
          <span class="field-label">End</span>
          <DecimalStepper
            value={endSec}
            min={endMin}
            max={durationSec}
            step={0.1}
            editable
            format={formatTimecodeSec}
            parseInput={parseTimecodeSec}
            ariaLabel="Note end"
            onChange={onEndChange}
            onManualChange={onEndChange}
          />
        </div>
      </div>
    </div>

    <p class="hint data">Span {formatTimecodeSec(spanSec)}</p>

    {#if annotation.anchor.eventId}
      {@const linked = doc.events.find((e) => e.id === annotation.anchor.eventId)}
      <p class="meta">
        Linked to {linked?.element?.code ?? linked?.label ?? annotation.anchor.eventId}
        {#if annotation.anchor.durationSec == null}
          · span follows element
        {/if}
      </p>
    {/if}
    {#if annotation.mediaRef}
      <p class="meta media">{annotation.mediaRef}</p>
    {/if}

    <div class="sep"></div>

    <button type="button" role="menuitem" onclick={setStartToPlayhead}>
      Start → playhead ({formatTimecodeSec(playhead)})
    </button>
    <button type="button" role="menuitem" onclick={setEndToPlayhead}>
      End → playhead ({formatTimecodeSec(playhead)})
    </button>

    <div class="sep"></div>

    <button type="button" role="menuitem" class="danger" onclick={doDelete}>Delete note</button>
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
    font-weight: 500;
    color: var(--edge);
    font-variant-numeric: tabular-nums;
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
  .body-field textarea {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid var(--border-frost);
    background: var(--surface-input-muted);
    border-radius: var(--control-radius);
    padding: 4px 6px;
    font-size: var(--type-sm);
    color: var(--ink);
    font-family: inherit;
    line-height: 1.35;
    resize: vertical;
    min-height: 52px;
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
  .meta {
    margin: 4px 2px 0;
    font-size: var(--type-micro);
    color: var(--edge);
    line-height: 1.35;
  }
  .meta.media {
    font-family: ui-monospace, monospace;
    font-size: var(--type-micro);
    word-break: break-all;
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
