<script lang="ts">
  import {
    applyBuilderToSelected,
    beginPlacementGhost,
    deselectAll,
  } from '../../store'
  import { encodePlacementPayload, PLACEMENT_MIME, type TheatricalPlacement } from '../../studio/placement'

  const DEFAULT_INTENT = 'custom.moment'

  interface Props {
    selected?: string | null
    horizontal?: boolean
    onPreview?: (detail: { code: string; theatrical: TheatricalPlacement }) => void
    onBuilt?: (detail: { code: string; theatrical: TheatricalPlacement }) => void
  }

  let {
    selected = null,
    horizontal = false,
    onPreview,
    onBuilt,
  }: Props = $props()

  let label = $state('')
  let durationSec = $state(3)
  let staged = $state(false)
  let dragStarted = $state(false)

  const built = $derived.by((): TheatricalPlacement & { code: string } => {
    const code = label.trim() || 'Moment'
    return {
      code,
      intent: DEFAULT_INTENT,
      durationSec: Math.max(0.5, durationSec),
    }
  })

  const canAdd = $derived(label.trim().length > 0)

  $effect(() => {
    if (canAdd) onPreview?.({ code: built.code, theatrical: built })
    else onPreview?.({ code: '', theatrical: { intent: DEFAULT_INTENT, durationSec } })
  })

  function payload() {
    return {
      code: built.code,
      mode: 'theatrical' as const,
      theatrical: {
        intent: built.intent,
        durationSec: built.durationSec,
      },
    }
  }

  function stageElement() {
    if (!canAdd) return
    staged = true
    deselectAll()
    beginPlacementGhost(payload())
    onBuilt?.({ code: built.code, theatrical: built })
  }

  function replaceSelected() {
    if (!selected || !canAdd) return
    applyBuilderToSelected(selected, built.code, 'theatrical', {
      intent: built.intent,
      durationSec: built.durationSec,
    })
    onBuilt?.({ code: built.code, theatrical: built })
  }

  function clearEntry() {
    label = ''
    durationSec = 3
    staged = false
  }

  function armStaged() {
    if (dragStarted || !canAdd) return
    beginPlacementGhost(payload())
  }

  function onStagedDragStart(e: DragEvent) {
    if (!canAdd) return
    dragStarted = true
    e.dataTransfer?.setData(PLACEMENT_MIME, encodePlacementPayload(payload()))
    e.dataTransfer!.effectAllowed = 'copy'
  }

  function onStagedDragEnd() {
    setTimeout(() => {
      dragStarted = false
    }, 0)
  }
</script>

<div class="builder" class:horizontal>
  <div class="fields">
    <label class="wide">
      <span>Label</span>
      <input
        placeholder="e.g. Opening suspension"
        value={label}
        oninput={(e) => (label = (e.target as HTMLInputElement).value)}
      />
    </label>
    <label>
      <span>Duration (s)</span>
      <input
        class="data"
        type="number"
        min="0.5"
        max="30"
        step="0.5"
        value={durationSec}
        oninput={(e) => {
          const n = Number((e.target as HTMLInputElement).value)
          durationSec = Number.isFinite(n) ? n : 3
        }}
      />
    </label>
  </div>
  <p class="hint">Non-scored beat — staging, pause, or character moment on the ice.</p>

  <div class="actions">
    {#if staged && canAdd}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="staged-chip data glyph-theatrical"
        draggable="true"
        title="Drag onto the rink · click to pick up again"
        onclick={armStaged}
        ondragstart={onStagedDragStart}
        ondragend={onStagedDragEnd}
        role="button"
        tabindex="0"
        onkeydown={(e) => e.key === 'Enter' && armStaged()}
      >
        {built.code}
      </div>
    {/if}
    <button type="button" class="clear" onclick={clearEntry}>Clear</button>
    <button type="button" class="add" disabled={!canAdd} onclick={stageElement}>Stage</button>
    {#if selected}
      <button type="button" class="replace" disabled={!canAdd} onclick={replaceSelected}>
        Replace selected
      </button>
    {/if}
  </div>
</div>

<style>
  .builder {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px 12px;
    min-height: 0;
    overflow: auto;
  }
  .builder.horizontal {
    flex: 1;
  }
  .fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
  }
  label.wide {
    grid-column: 1 / -1;
  }
  label span {
    letter-spacing: 0.6px;
    text-transform: uppercase;
  }
  input {
    padding: 5px 7px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.3);
    border-radius: 3px;
    font-size: 11px;
  }
  .hint {
    margin: 0;
    font-size: 9px;
    color: var(--edge);
    line-height: 1.35;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .staged-chip {
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid rgba(46, 77, 12, 0.45);
    background: rgba(46, 77, 12, 0.12);
    font-size: 11px;
    font-weight: 600;
    cursor: grab;
  }
  .staged-chip:active {
    cursor: grabbing;
  }
  button {
    padding: 5px 10px;
    font-size: 10px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 4px;
    cursor: pointer;
  }
  button.add {
    background: rgba(118, 159, 205, 0.22);
    border-color: rgba(118, 159, 205, 0.55);
  }
  button:disabled {
    opacity: 0.45;
    cursor: default;
  }
</style>
