<script lang="ts">
  import ElementBuilder from './design/ElementBuilder.svelte'
  import ElementEditor from './design/ElementEditor.svelte'
  import ExpressionBuilder from './design/ExpressionBuilder.svelte'
  import PcsTab from './design/PcsTab.svelte'
  import RosterTab from './design/RosterTab.svelte'
  import type { ProgramDocument } from '../types'
  import type { ExpressionBuildDetail } from '../data/expressions'
  import {
    encodePlacementPayload,
    PLACEMENT_MIME,
    type BuilderMode,
    type TheatricalPlacement,
  } from '../studio/placement'
  import {
    beginPlacementGhost,
    placementGhost,
    placementPhysicsHint,
    program,
    setBuilderPreview,
  } from '../store'
  import { physicsHintClass, type PlacementPhysicsHint } from '../studio/placementPhysics'
  import { isDesignEditable } from '../studio/designEdit'

  interface Props {
    selected?: string | null
    pathDrawing?: boolean
    onTogglePathDraw?: () => void
  }

  let { selected = null, pathDrawing = false, onTogglePathDraw }: Props = $props()

  type Tab = 'edit' | 'roster' | 'jump' | 'spin' | 'step' | 'theatrical' | 'pcs'
  let tab = $state<Tab>('jump')
  let statusMsg = $state('')
  let previewCode = $state('')
  let expressionExtra = $state<ExpressionBuildDetail | null>(null)
  let armed = $state(false)
  let dragStarted = $state(false)
  let physicsHint = $state<PlacementPhysicsHint | null>(null)
  let doc = $state<ProgramDocument | null>(null)

  program.subscribe((v) => {
    doc = v
  })

  const selectedEvent = $derived(
    selected && doc ? (doc.events.find((e) => e.id === selected) ?? null) : null,
  )
  const editableEvent = $derived(
    selectedEvent && isDesignEditable(selectedEvent) ? selectedEvent : null,
  )

  let lastAutoEditFor = $state<string | null>(null)
  $effect(() => {
    const id = selected
    if (id === lastAutoEditFor) return
    lastAutoEditFor = id
    if (!id || !doc) return
    const ev = doc.events.find((e) => e.id === id)
    if (ev && isDesignEditable(ev)) tab = 'edit'
  })

  placementGhost.subscribe((v) => {
    armed = !!v
  })
  placementPhysicsHint.subscribe((v) => {
    physicsHint = v
  })

  $effect(() => {
    if (tab === 'pcs' || tab === 'edit' || tab === 'roster') {
      previewCode = ''
      expressionExtra = null
      setBuilderPreview(null)
    }
  })

  function previewPayload():
    | {
        code: string
        mode: BuilderMode
        theatrical?: TheatricalPlacement
        expressionId?: string
        durationSec?: number
      }
    | null {
    if (!previewCode) return null
    if (tab === 'theatrical' && expressionExtra) {
      return {
        code: previewCode,
        mode: expressionExtra.mode,
        expressionId: expressionExtra.expressionId,
        durationSec: expressionExtra.durationSec,
        theatrical:
          expressionExtra.mode === 'theatrical'
            ? {
                intent: expressionExtra.expressionId,
                focus: expressionExtra.focus,
                durationSec: expressionExtra.durationSec,
              }
            : undefined,
      }
    }
    return { code: previewCode, mode: tab as BuilderMode }
  }

  function onBuilt(detail: { code: string }) {
    statusMsg = detail.code ? `Built ${detail.code}` : ''
    setTimeout(() => {
      statusMsg = ''
    }, 2200)
  }

  function onPreview(code: string) {
    previewCode = code
    if (tab !== 'pcs' && tab !== 'theatrical' && code) {
      setBuilderPreview({ code, mode: tab as BuilderMode })
    } else if (tab !== 'pcs' && tab !== 'theatrical') {
      setBuilderPreview(null)
    }
  }

  function onExpressionPreview(detail: ExpressionBuildDetail | null) {
    if (!detail) {
      previewCode = ''
      expressionExtra = null
      setBuilderPreview(null)
      return
    }
    previewCode = detail.code
    expressionExtra = detail
    setBuilderPreview({
      code: detail.code,
      mode: detail.mode,
      expressionId: detail.expressionId,
      durationSec: detail.durationSec,
      theatrical:
        detail.mode === 'theatrical'
          ? { intent: detail.expressionId, focus: detail.focus, durationSec: detail.durationSec }
          : undefined,
    })
  }

  function onDragStart(e: DragEvent) {
    const payload = previewPayload()
    if (!payload || tab === 'pcs') return
    dragStarted = true
    e.dataTransfer?.setData(PLACEMENT_MIME, encodePlacementPayload(payload))
    e.dataTransfer!.effectAllowed = 'copy'
  }

  function onDragEnd() {
    setTimeout(() => {
      dragStarted = false
    }, 0)
  }

  function armFromBar() {
    const payload = previewPayload()
    if (dragStarted || !payload || tab === 'pcs') return
    beginPlacementGhost(payload)
  }
  function onRosterPicked(detail: { code: string; applied: boolean }) {
    statusMsg = detail.applied ? `Applied ${detail.code}` : `Staged ${detail.code}`
    setTimeout(() => {
      statusMsg = ''
    }, 2200)
  }
</script>

<div class="builder-pane pane-fill">
  <div class="bar">
    <div class="tabs">
      <button
        type="button"
        class:active={tab === 'edit'}
        class:has-selection={!!editableEvent}
        onclick={() => (tab = 'edit')}
      >
        Edit
      </button>
      <button
        type="button"
        class:active={tab === 'roster'}
        onclick={() => (tab = 'roster')}
      >
        Roster
      </button>
      <span class="tab-sep" aria-hidden="true"></span>
      <button type="button" class:active={tab === 'jump'} onclick={() => (tab = 'jump')}>Jumps</button>
      <button type="button" class:active={tab === 'spin'} onclick={() => (tab = 'spin')}>Spins</button>
      <button type="button" class:active={tab === 'step'} onclick={() => (tab = 'step')}>Steps</button>
      <button type="button" class:active={tab === 'theatrical'} onclick={() => (tab = 'theatrical')}>
        Expression
      </button>
      <span class="tab-sep" aria-hidden="true"></span>
      <button type="button" class:active={tab === 'pcs'} onclick={() => (tab = 'pcs')}>PCS</button>
    </div>
    {#if onTogglePathDraw}
      <button
        type="button"
        class="draw-path"
        class:active={pathDrawing}
        disabled={!selected}
        onclick={onTogglePathDraw}
        title="Draw blade path for selected event (draft until Save)"
      >
        {pathDrawing ? 'Cancel draw' : 'Draw path'}
      </button>
    {/if}
    {#if tab !== 'pcs' && tab !== 'theatrical' && tab !== 'edit' && tab !== 'roster'}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="preview data"
        class:empty={!previewCode}
        class:armed={armed}
        class:draggable={!!previewCode}
        draggable={!!previewCode}
        title={previewCode ? 'Drag onto the rink, or click Stage in the builder' : ''}
        ondragstart={onDragStart}
        ondragend={onDragEnd}
        onclick={armFromBar}
        onkeydown={(e) => e.key === 'Enter' && armFromBar()}
        role="button"
        tabindex={previewCode ? 0 : -1}
      >
        {previewCode || '—'}
      </div>
    {:else if tab === 'theatrical'}
      <div class="preview data theatrical" class:empty={!previewCode} class:armed={armed}>
        {previewCode || '—'}
      </div>
    {:else}
      <div class="preview-slot" aria-hidden="true"></div>
    {/if}
    {#if statusMsg}
      <span class="status data">{statusMsg}</span>
    {/if}
  </div>

  <div class="tab-body design-tab-body">
  {#if tab === 'edit'}
    {#if editableEvent && doc}
      <ElementEditor {doc} event={editableEvent} />
    {:else}
      <div class="edit-empty">
        <p>Select an element, turn, or expression on the rink, timeline, or protocol table.</p>
      </div>
    {/if}
  {:else if tab === 'roster'}
    <RosterTab {selected} onPicked={onRosterPicked} />
  {:else if tab === 'pcs'}
    <PcsTab compact />
  {:else if tab === 'theatrical'}
    <ExpressionBuilder {selected} horizontal onBuilt={onBuilt} onPreview={onExpressionPreview} />
  {:else}
    <ElementBuilder
      {selected}
      mode={tab}
      horizontal
      showModeTabs={false}
      onBuilt={onBuilt}
      onPreview={onPreview}
    />
    {#if tab === 'jump' && physicsHint}
      <p class="physics-hint {physicsHintClass(physicsHint.severity)}">{physicsHint.message}</p>
    {/if}
  {/if}
  </div>
</div>

<style>
  .builder-pane {
    overflow: hidden;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 10px;
    flex: 0 0 var(--design-bar-height);
    height: var(--design-bar-height);
    box-sizing: border-box;
    flex-wrap: nowrap;
    border-bottom: 1px solid rgba(185, 215, 234, 0.35);
    min-width: 0;
  }
  .tabs {
    display: flex;
    align-items: center;
    gap: 4px;
    flex: 0 0 auto;
    flex-wrap: nowrap;
    height: 100%;
  }
  .tabs button {
    padding: 5px 10px;
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--edge);
    background: transparent;
    border: 1px solid transparent;
    border-radius: 4px;
    cursor: pointer;
  }
  .tabs button.active {
    color: var(--ink);
    border-color: rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
  }
  .tabs button.has-selection:not(.active) {
    color: var(--accent-slate);
    border-color: rgba(118, 159, 205, 0.35);
  }
  .tab-sep {
    width: 1px;
    height: 18px;
    background: rgba(185, 215, 234, 0.45);
    margin: 0 4px;
  }
  .draw-path {
    padding: 5px 10px;
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
    background: transparent;
    border: 1px solid rgba(185, 215, 234, 0.45);
    border-radius: 4px;
    cursor: pointer;
    font-family: inherit;
    flex-shrink: 0;
    height: var(--control-height-chip);
    box-sizing: border-box;
  }
  .draw-path.active {
    color: var(--ink);
    background: rgba(118, 159, 205, 0.28);
    border-color: rgba(118, 159, 205, 0.85);
  }
  .draw-path:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .preview,
  .preview-slot {
    flex: 1 1 48px;
    min-width: 0;
    height: var(--control-height-chip);
    box-sizing: border-box;
  }
  .preview-slot {
    flex-shrink: 1;
    pointer-events: none;
  }
  .preview {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    font-size: 14px;
    font-weight: 500;
    text-align: right;
    color: var(--ink);
    padding: 0 8px;
    border-radius: 4px;
    border: 1px solid transparent;
    user-select: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .preview.theatrical {
    font-size: 12px;
    color: var(--accent-forest);
  }
  .preview.draggable {
    cursor: grab;
    border-color: rgba(185, 215, 234, 0.45);
    background: rgba(255, 255, 255, 0.28);
  }
  .preview.draggable:active {
    cursor: grabbing;
  }
  .preview.armed {
    border-color: var(--accent);
    background: rgba(118, 159, 205, 0.18);
    box-shadow: 0 0 0 2px rgba(118, 159, 205, 0.2);
  }
  .preview.theatrical.armed {
    border-color: rgba(var(--forest-rgb), 0.55);
    background: rgba(var(--teal-rgb), 0.12);
    box-shadow: 0 0 0 2px rgba(var(--teal-rgb), 0.16);
  }
  .preview.empty {
    color: var(--edge);
    font-size: 14px;
  }
  .status {
    font-size: 9px;
    color: var(--accent);
    white-space: nowrap;
    flex: 0 0 auto;
  }
  .edit-empty {
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px 20px;
    text-align: center;
  }
  .edit-empty p {
    margin: 0;
    max-width: 28ch;
    font-size: 11px;
    line-height: 1.45;
    color: var(--edge);
  }
  .physics-hint {
    margin: 0;
    padding: 6px 12px 8px;
    font-size: 10px;
    line-height: 1.35;
    border-top: 1px solid rgba(185, 215, 234, 0.35);
  }
  .physics-hint.physics-info {
    color: var(--ink);
  }
  .physics-hint.physics-warn {
    color: #9a4500;
  }
  .physics-hint.physics-block {
    color: #9a2000;
    font-weight: 500;
  }
</style>
