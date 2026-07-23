<script lang="ts">
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import { ANNOTATION_MIN_DURATION_SEC } from '../../studio/annotations'
  import { fitMenuInViewport } from '../../studio/menuPosition'
  import { formatTimecodeSec, parseTimecodeSec } from '../../studio/transportTime'
  import {
    annotationCreateDialog,
    closeNoteCreateDialog,
    commitNoteCreateDialog,
    program,
  } from '../../store'

  let draft = $state<{
    startSec: number
    endSec: number
    body: string
    eventId?: string
    pos?: { x: number; y: number }
    linkedLabel?: string
  } | null>(null)
  let anchor = $state<{ clientX: number; clientY: number } | null>(null)
  let durationSec = $state(0)
  let popoverEl = $state<HTMLFormElement | undefined>()
  let popoverPos = $state({ left: 0, top: 0 })

  annotationCreateDialog.subscribe((v) => {
    if (!v) {
      draft = null
      anchor = null
      return
    }
    anchor = { clientX: v.clientX, clientY: v.clientY }
    draft = {
      startSec: v.startSec,
      endSec: v.endSec,
      body: v.body,
      eventId: v.eventId,
      pos: v.pos,
      linkedLabel: v.linkedLabel,
    }
  })

  program.subscribe((doc) => {
    durationSec = doc?.music.durationSec ?? 0
  })

  const open = $derived(draft != null)
  const spanSec = $derived(draft ? Math.max(0, draft.endSec - draft.startSec) : 0)
  const startMax = $derived(Math.max(0, durationSec - ANNOTATION_MIN_DURATION_SEC))
  const endMin = $derived(draft ? draft.startSec + ANNOTATION_MIN_DURATION_SEC : ANNOTATION_MIN_DURATION_SEC)

  $effect(() => {
    if (anchor && popoverEl) {
      popoverPos = fitMenuInViewport(anchor.clientX, anchor.clientY, popoverEl)
    }
  })

  function onCancel() {
    closeNoteCreateDialog()
  }

  function onAdd() {
    if (!draft) return
    commitNoteCreateDialog({
      startSec: draft.startSec,
      endSec: draft.endSec,
      body: draft.body,
      eventId: draft.eventId,
      pos: draft.pos,
    })
  }

  function onStartChange(startSec: number) {
    if (!draft) return
    let endSec = draft.endSec
    if (endSec < startSec + ANNOTATION_MIN_DURATION_SEC) {
      endSec = Math.min(durationSec, startSec + ANNOTATION_MIN_DURATION_SEC)
    }
    draft = { ...draft, startSec, endSec }
  }

  function onEndChange(endSec: number) {
    if (!draft) return
    draft = { ...draft, endSec }
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (!open) return
    if (e.key === 'Escape') {
      e.preventDefault()
      onCancel()
    }
  }
</script>

<svelte:window onclick={onCancel} onkeydown={onWindowKeydown} />

{#if open && draft}
  <form
    bind:this={popoverEl}
    class="popover"
    style="left:{popoverPos.left}px;top:{popoverPos.top}px"
    role="dialog"
    aria-label="Add note"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.stopPropagation()}
    onsubmit={(e) => {
      e.preventDefault()
      onAdd()
    }}
  >
    <div class="head">Add note</div>

    <label class="body-field">
      <span class="field-label">Text</span>
      <textarea rows="3" placeholder="Coach note" bind:value={draft.body}></textarea>
    </label>

    {#if draft.linkedLabel}
      <p class="meta">Linked to {draft.linkedLabel}</p>
    {/if}

    <div class="time-row">
      <div class="time-field">
        <span class="field-label">Start</span>
        <DecimalStepper
          value={draft.startSec}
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
          value={draft.endSec}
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

    <p class="hint data">Span {formatTimecodeSec(spanSec)}</p>

    <footer>
      <button type="button" class="btn-secondary" onclick={onCancel}>Cancel</button>
      <button type="submit" class="btn-affirm">Add</button>
    </footer>
  </form>
{/if}

<style>
  .popover {
    position: fixed;
    z-index: 200;
    width: 228px;
    padding: 6px 8px 8px;
    border-radius: 8px;
    background: var(--surface-popover);
    backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
    border: 1px solid var(--border-frost);
    box-shadow: var(--shadow-ink);
    --control-height-input: 22px;
  }
  .head {
    font-size: 11px;
    font-weight: 600;
    color: var(--ink);
    padding: 2px 2px 6px;
  }
  .body-field {
    display: block;
    margin-bottom: 6px;
  }
  .field-label {
    display: block;
    font-size: 8px;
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
    font-size: 10px;
    color: var(--ink);
    font-family: inherit;
    line-height: 1.35;
    resize: vertical;
    min-height: 52px;
  }
  .meta {
    margin: 0 2px 6px;
    font-size: 8px;
    color: var(--edge);
    line-height: 1.35;
  }
  .time-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .time-field {
    min-width: 0;
  }
  .popover :global(.decimal-stepper) {
    padding: 0 1px;
  }
  .popover :global(.decimal-stepper .step) {
    width: 12px;
    font-size: 10px;
  }
  .popover :global(.decimal-stepper .value),
  .popover :global(.decimal-stepper .value-input) {
    font-size: 8px;
    font-variant-numeric: tabular-nums;
  }
  .hint {
    margin: 6px 2px 0;
    font-size: 8px;
    color: var(--edge);
    opacity: 0.85;
  }
  footer {
    display: flex;
    justify-content: flex-end;
    gap: 4px;
    margin-top: 8px;
  }
  footer :global(.btn-secondary),
  footer :global(.btn-affirm) {
    min-height: auto;
    padding: 3px 8px;
    font-size: 10px;
    font-family: inherit;
    cursor: pointer;
  }
</style>
