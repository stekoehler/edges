<script lang="ts">
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import { CHAPTER_MIN_DURATION_SEC } from '../../studio/chapters'
  import { fitMenuInViewport } from '../../studio/menuPosition'
  import { formatTimecodeSec, parseTimecodeSec } from '../../studio/transportTime'
  import {
    addChapter,
    chapterCreateDialog,
    closeChapterCreateDialog,
    program,
  } from '../../store'

  let draft = $state<{ startSec: number; endSec: number; label: string } | null>(null)
  let anchor = $state<{ clientX: number; clientY: number } | null>(null)
  let durationSec = $state(0)
  let popoverEl = $state<HTMLFormElement | undefined>()
  let popoverPos = $state({ left: 0, top: 0 })

  chapterCreateDialog.subscribe((v) => {
    if (!v) {
      draft = null
      anchor = null
      return
    }
    anchor = { clientX: v.clientX, clientY: v.clientY }
    draft = {
      startSec: v.startSec,
      endSec: v.endSec,
      label: v.defaultLabel,
    }
  })

  program.subscribe((doc) => {
    durationSec = doc?.music.durationSec ?? 0
  })

  const open = $derived(draft != null)
  const spanSec = $derived(draft ? Math.max(0, draft.endSec - draft.startSec) : 0)
  const startMax = $derived(Math.max(0, durationSec - CHAPTER_MIN_DURATION_SEC))
  const endMin = $derived(draft ? draft.startSec + CHAPTER_MIN_DURATION_SEC : CHAPTER_MIN_DURATION_SEC)

  const formatSec = formatTimecodeSec

  $effect(() => {
    if (anchor && popoverEl) {
      popoverPos = fitMenuInViewport(anchor.clientX, anchor.clientY, popoverEl)
    }
  })

  function onCancel() {
    closeChapterCreateDialog()
  }

  function onAdd() {
    if (!draft) return
    addChapter({
      label: draft.label,
      startSec: draft.startSec,
      endSec: draft.endSec,
    })
  }

  function onStartChange(startSec: number) {
    if (!draft) return
    let endSec = draft.endSec
    if (endSec < startSec + CHAPTER_MIN_DURATION_SEC) {
      endSec = Math.min(durationSec, startSec + CHAPTER_MIN_DURATION_SEC)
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
    aria-label="Add chapter"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.stopPropagation()}
    onsubmit={(e) => {
      e.preventDefault()
      onAdd()
    }}
  >
    <div class="head">Add chapter</div>

    <label class="name-field">
      <span class="field-label">Name</span>
      <input type="text" placeholder="Chapter name" bind:value={draft.label} />
    </label>

    <div class="time-row">
      <div class="time-field">
        <span class="field-label">Start</span>
        <DecimalStepper
          value={draft.startSec}
          min={0}
          max={startMax}
          step={0.1}
          editable
          format={formatSec}
          parseInput={parseTimecodeSec}
          ariaLabel="Chapter start"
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
          format={formatSec}
          parseInput={parseTimecodeSec}
          ariaLabel="Chapter end"
          onChange={onEndChange}
          onManualChange={onEndChange}
        />
      </div>
    </div>

    <p class="hint data">Span {formatTimecodeSec(spanSec)}</p>

    <footer>
      <button type="button" onclick={onCancel}>Cancel</button>
      <button type="submit" class="primary">Add</button>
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
    background: rgba(255, 255, 255, 0.94);
    backdrop-filter: blur(16px);
    border: 1px solid rgba(185, 215, 234, 0.55);
    box-shadow: 0 12px 32px rgba(46, 74, 99, 0.18);
    --control-height-input: 22px;
  }
  .head {
    font-size: 11px;
    font-weight: 600;
    color: var(--ink);
    padding: 2px 2px 6px;
  }
  .name-field {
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
  .name-field input {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.5);
    padding: 3px 6px;
    font: inherit;
    font-size: 10px;
    color: var(--ink);
    border-radius: 4px;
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
  button {
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.45);
    padding: 3px 8px;
    font-size: 10px;
    font-family: inherit;
    cursor: pointer;
    border-radius: 4px;
  }
  .primary {
    background: rgba(118, 159, 205, 0.22);
    border-color: rgba(118, 159, 205, 0.85);
    font-weight: 600;
  }
</style>
