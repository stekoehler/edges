<script lang="ts">
  import { on } from 'svelte/events'
  import { get } from 'svelte/store'
  import { elementValue } from '../../engine/score'
  import { eventMenuTitle } from '../../studio/eventEditor'
  import { fitMenuInViewport } from '../../studio/menuPosition'
  import { formatDecimal, parseDecimalInput } from '../../studio/formatNumber'
  import { findPathOwnerEventId } from '../../studio/pathDraw'
  import {
    eventPathMetrics,
    formatPathMetrics,
    formatPathMetricsHint,
  } from '../../studio/pathMetrics'
  import type { PlacementPayload } from '../../studio/placement'
  import {
    addAnnotation,
    addChoreoMovesToSequence,
    addTurnsToStepSequence,
    beginPathDrawSession,
    beginPlacementGhost,
    builderPreview,
    clearEventPath,
    clearPlacement,
    compileChoreoSequence,
    compileStepSequence,
    copyEvent,
    currentTime,
    deleteEvent,
    duplicateEvent,
    eventClipboard,
    glideSpeedMps,
    moveEventToPlayhead,
    openAnnotationMenu,
    pasteEvent,
    placeElementAt,
    placementGhost,
    program,
    rinkMenu,
    selectedMovementIds,
    updateElement,
    updateEvent,
  } from '../../store'
  import {
    childChoreoMovesForSequence,
    isCompileableChoreoEvent,
    isCompiledChoreoSequence,
    isUnlinkedCompileableChoreo,
    listCompiledChoreoSequences,
  } from '../../engine/choreoSequence'
  import {
    childTurnsForSequence,
    isCompileableTurnEvent,
    isCompiledStepSequence,
    isUnlinkedCompileableTurn,
    listCompiledStepSequences,
  } from '../../engine/stepSequence'
  import type { ProgramDocument, ProgramEvent } from '../../types'

  let menu = $state<{
    clientX: number
    clientY: number
    rinkPos: { x: number; y: number }
    targetEventId?: string | null
    pathLegLabel?: string
  } | null>(null)
  let preview = $state<PlacementPayload | null>(null)
  let ghost = $state<{
    payload?: PlacementPayload
    existingEventId?: string
    pos: { x: number; y: number }
  } | null>(null)
  let doc = $state<ProgramDocument | null>(null)
  let clipboard = $state<ProgramEvent | null>(null)
  let playhead = $state(0)
  let speedMps = $state(5.5)
  let movementSel = $state<string[]>([])

  rinkMenu.subscribe((v) => {
    menu = v
  })
  builderPreview.subscribe((v) => {
    preview = v
  })
  placementGhost.subscribe((v) => {
    ghost = v
  })
  program.subscribe((v) => {
    doc = v
  })
  eventClipboard.subscribe((v) => {
    clipboard = v
  })
  currentTime.subscribe((v) => {
    playhead = v
  })
  glideSpeedMps.subscribe((v) => {
    speedMps = v
  })
  selectedMovementIds.subscribe((v) => {
    movementSel = v
  })

  const target = $derived(
    menu?.targetEventId && doc
      ? (doc.events.find((e) => e.id === menu!.targetEventId) ?? null)
      : null,
  )

  const compileTurnIds = $derived.by(() => {
    const ids = new Set(movementSel)
    if (target && isCompileableTurnEvent(target)) ids.add(target.id)
    return [...ids].filter((id) => {
      const ev = doc?.events.find((e) => e.id === id)
      return ev && isCompileableTurnEvent(ev)
    })
  })

  const canCompileStSq = $derived(compileTurnIds.length >= 2)

  const compileChoreoMoveIds = $derived.by(() => {
    const ids = new Set(movementSel)
    if (target && isCompileableChoreoEvent(target)) ids.add(target.id)
    return [...ids].filter((id) => {
      const ev = doc?.events.find((e) => e.id === id)
      return ev && isCompileableChoreoEvent(ev)
    })
  })

  const canCompileChSq = $derived(compileChoreoMoveIds.length >= 2)

  const choreoMovesToAdd = $derived.by(() => {
    const ids = new Set(movementSel)
    if (target && isUnlinkedCompileableChoreo(target)) ids.add(target.id)
    return [...ids].filter((id) => {
      const e = doc?.events.find((ev) => ev.id === id)
      return e && isUnlinkedCompileableChoreo(e)
    })
  })

  const addToChoreoSequenceTargets = $derived.by(() => {
    if (!doc || choreoMovesToAdd.length === 0) return []
    const events = doc.events
    let sequences = listCompiledChoreoSequences(events)
    if (target?.element?.type === 'choreo_sequence' && isCompiledChoreoSequence(target, events)) {
      sequences = sequences.filter((s) => s.id === target.id)
    }
    return sequences.map((seq) => ({
      id: seq.id,
      code: seq.element!.code,
      childCount: childChoreoMovesForSequence(events, seq.id).length,
    }))
  })

  const canAddToCompiledChoreoSequence = $derived(
    choreoMovesToAdd.length > 0 && addToChoreoSequenceTargets.length > 0,
  )

  const turnsToAdd = $derived.by(() => {
    const ids = new Set(movementSel)
    if (target && isUnlinkedCompileableTurn(target)) ids.add(target.id)
    return [...ids].filter((id) => {
      const e = doc?.events.find((ev) => ev.id === id)
      return e && isUnlinkedCompileableTurn(e)
    })
  })

  const addToSequenceTargets = $derived.by(() => {
    if (!doc || turnsToAdd.length === 0) return []
    const events = doc.events
    let sequences = listCompiledStepSequences(events)
    if (target?.element?.type === 'step_sequence' && isCompiledStepSequence(target, events)) {
      sequences = sequences.filter((s) => s.id === target.id)
    }
    return sequences.map((seq) => ({
      id: seq.id,
      code: seq.element!.code,
      childCount: childTurnsForSequence(events, seq.id).length,
    }))
  })

  const canAddToCompiledSequence = $derived(
    turnsToAdd.length > 0 && addToSequenceTargets.length > 0,
  )

  const derivedStepSequence = $derived(
    target?.element?.type === 'step_sequence' && doc
      ? childTurnsForSequence(doc.events, target.id).length > 0
      : false,
  )

  const derivedChoreoSequence = $derived(
    target?.element?.type === 'choreo_sequence' && doc
      ? childChoreoMovesForSequence(doc.events, target.id).length > 0
      : false,
  )

  const derivedSequence = $derived(derivedStepSequence || derivedChoreoSequence)

  const canPlace = $derived(Boolean(menu && (ghost || preview) && !target))
  const canPaste = $derived(Boolean(menu && clipboard))
  const pathStat = $derived(target ? eventPathMetrics(target, speedMps) : null)

  const pathOwnerId = $derived(
    target && doc ? findPathOwnerEventId(target.id, doc.events) : null,
  )

  const canEditPath = $derived(
    Boolean(target?.pathCurve?.segments?.length || pathOwnerId),
  )

  let menuEl = $state<HTMLDivElement | undefined>()
  let menuPos = $state({ left: 0, top: 0 })

  $effect(() => {
    if (menu && menuEl) {
      menuPos = fitMenuInViewport(menu.clientX, menu.clientY, menuEl)
    }
  })

  $effect(() => {
    if (!menu || !menuEl) return
    const el = menuEl
    return on(window, 'mousedown', (e) => {
      const t = e.target as Node | null
      if (t && el.contains(t)) return
      close()
    })
  })

  function close() {
    rinkMenu.set(null)
  }

  function placeHere() {
    if (!menu) return
    const payload = ghost?.payload ?? preview
    if (!payload) return
    placeElementAt(payload, menu.rinkPos)
    close()
  }

  function dragFromHere() {
    if (!menu || !preview) return
    beginPlacementGhost(preview, menu.rinkPos)
    close()
  }

  function cancelPending() {
    clearPlacement()
    close()
  }

  function onCodeInput(e: Event) {
    if (!target || derivedStepSequence) return
    const code = (e.target as HTMLInputElement).value
    updateElement(target.id, { code })
    updateEvent(target.id, { label: code })
    const bv = doc ? elementValue(code, doc) : null
    if (bv != null) updateElement(target.id, { plannedBaseValue: bv })
  }

  function onLabelInput(e: Event) {
    if (!target) return
    updateEvent(target.id, { label: (e.target as HTMLInputElement).value })
  }

  function onStartInput(e: Event) {
    if (!target) return
    const v = parseDecimalInput((e.target as HTMLInputElement).value)
    if (v == null || !Number.isFinite(v)) return
    updateEvent(target.id, { time: { ...target.time, startSec: v } })
  }

  function onDurationInput(e: Event) {
    if (!target) return
    const v = parseDecimalInput((e.target as HTMLInputElement).value)
    if (v == null || !Number.isFinite(v) || v <= 0) return
    updateEvent(target.id, { time: { ...target.time, durationSec: v } })
  }

  function fmtSec(n: number | undefined | null): string {
    if (n == null || !Number.isFinite(n)) return ''
    return formatDecimal(n, 1)
  }

  function doCopy() {
    if (!target) return
    copyEvent(target.id)
  }

  function doPasteHere() {
    if (!menu) return
    pasteEvent(menu.rinkPos, playhead)
  }

  function doDuplicate() {
    if (!target) return
    duplicateEvent(target.id)
  }

  function doDelete() {
    if (!target) return
    deleteEvent(target.id)
  }

  function doClearPath() {
    if (!target) return
    const doc = get(program)
    const ownerId = doc ? (findPathOwnerEventId(target.id, doc.events) ?? target.id) : target.id
    clearEventPath(ownerId)
    close()
  }

  function doDrawPath() {
    if (!target) return
    beginPathDrawSession(target.id)
    close()
  }

  function doEditPath() {
    if (!target) return
    beginPathDrawSession(target.id, { edit: true })
    close()
  }

  function doMoveToPlayhead() {
    if (!target) return
    moveEventToPlayhead(target.id)
    close()
  }

  function doAddCoachNote() {
    const currentMenu = get(rinkMenu)
    if (!currentMenu?.targetEventId) return
    const currentDoc = get(program)
    const event = currentDoc?.events.find((e) => e.id === currentMenu.targetEventId)
    if (!event) return
    const id = addAnnotation({
      eventId: event.id,
      atSec: event.time.startSec,
      pos: currentMenu.rinkPos,
    })
    openAnnotationMenu({
      clientX: currentMenu.clientX,
      clientY: currentMenu.clientY,
      annotationId: id,
    })
  }

  function doCompileStSq() {
    if (!canCompileStSq) return
    const containerId =
      target?.element?.type === 'step_sequence' ? target.id : undefined
    compileStepSequence(compileTurnIds, { containerId })
    close()
  }

  function doCompileChSq() {
    if (!canCompileChSq) return
    const containerId =
      target?.element?.type === 'choreo_sequence' ? target.id : undefined
    compileChoreoSequence(compileChoreoMoveIds, { containerId })
    close()
  }

  function doAddToChoreoSequence(sequenceId: string) {
    if (!choreoMovesToAdd.length) return
    addChoreoMovesToSequence(sequenceId, choreoMovesToAdd)
    close()
  }

  function doAddToSequence(sequenceId: string) {
    if (!turnsToAdd.length) return
    addTurnsToStepSequence(sequenceId, turnsToAdd)
    close()
  }
</script>

{#if menu}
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
    {#if target}
      <div class="head">
        <span class="head-label">{menu.pathLegLabel ?? eventMenuTitle(target)}</span>
        <span class="head-kind">{menu.pathLegLabel ? 'path' : target.kind}</span>
      </div>

      <div class="fields">
        {#if target.element}
          <label>
            <span>Code</span>
            {#if derivedSequence}
              <span class="derived-readonly data">{target.element.code}</span>
            {:else}
              <input class="data" value={target.element.code} oninput={onCodeInput} />
            {/if}
          </label>
        {/if}
        <label>
          <span>Label</span>
          <input value={target.label ?? ''} oninput={onLabelInput} />
        </label>
        <label>
          <span>Start</span>
          {#if derivedSequence}
            <span class="derived-readonly data">{fmtSec(target.time.startSec)}</span>
          {:else}
            <input
              class="data"
              type="text"
              inputmode="decimal"
              value={fmtSec(target.time.startSec)}
              oninput={onStartInput}
            />
          {/if}
          <span class="unit">s</span>
        </label>
        <label>
          <span>Duration</span>
          {#if derivedSequence}
            <span class="derived-readonly data">{target.time.durationSec != null ? fmtSec(target.time.durationSec) : '—'}</span>
          {:else}
            <input
              class="data"
              type="text"
              inputmode="decimal"
              value={fmtSec(target.time.durationSec ?? 1)}
              oninput={onDurationInput}
            />
          {/if}
          <span class="unit">s</span>
        </label>
      </div>

      <div class="sep"></div>

      {#if canEditPath}
        <button type="button" role="menuitem" onclick={doEditPath}>Edit points…</button>
      {:else}
        <button type="button" role="menuitem" onclick={doDrawPath}>Draw path…</button>
      {/if}
      {#if target.path?.length || target.pathCurve?.segments?.length || pathOwnerId}
        <button type="button" role="menuitem" onclick={doClearPath}>Clear path</button>
      {/if}
      {#if pathStat}
        <div class="path-metrics data" title={formatPathMetricsHint(speedMps)}>
          Path · {formatPathMetrics(pathStat)}
        </div>
      {/if}
      <button type="button" role="menuitem" onclick={doMoveToPlayhead}>
        Move to playhead ({playhead.toFixed(1)}s)
      </button>
      <button type="button" role="menuitem" onclick={doAddCoachNote}>Add note…</button>

      {#if canAddToCompiledChoreoSequence}
        <div class="sep"></div>
        {#each addToChoreoSequenceTargets as seq (seq.id)}
          <button type="button" role="menuitem" onclick={() => doAddToChoreoSequence(seq.id)}>
            Add {choreoMovesToAdd.length} move{choreoMovesToAdd.length === 1 ? '' : 's'} to {seq.code}
            <span class="menu-hint">({seq.childCount} linked)</span>
          </button>
        {/each}
      {/if}

      {#if canAddToCompiledSequence}
        <div class="sep"></div>
        {#each addToSequenceTargets as seq (seq.id)}
          <button type="button" role="menuitem" onclick={() => doAddToSequence(seq.id)}>
            Add {turnsToAdd.length} turn{turnsToAdd.length === 1 ? '' : 's'} to {seq.code}
            <span class="menu-hint">({seq.childCount} linked)</span>
          </button>
        {/each}
      {/if}

      {#if canCompileChSq}
        <div class="sep"></div>
        <button type="button" role="menuitem" onclick={doCompileChSq}>
          Compile to choreo sequence ({compileChoreoMoveIds.length} moves)
        </button>
      {/if}

      {#if canCompileStSq}
        <div class="sep"></div>
        <button type="button" role="menuitem" onclick={doCompileStSq}>
          Compile to step sequence ({compileTurnIds.length} turns)
        </button>
      {/if}

      <div class="sep"></div>

      <button type="button" role="menuitem" onclick={doCopy}>Copy</button>
      <button type="button" role="menuitem" disabled={!clipboard} onclick={doPasteHere}>
        Paste here
      </button>
      <button type="button" role="menuitem" onclick={doDuplicate}>Duplicate</button>

      <div class="sep"></div>

      <button type="button" role="menuitem" class="danger" onclick={doDelete}>Delete</button>
    {:else}
      {#if canPlace}
        <button type="button" role="menuitem" onclick={placeHere}>
          Place {ghost?.payload?.code ?? preview?.code} here
        </button>
      {/if}
      {#if preview && !ghost}
        <button type="button" role="menuitem" onclick={dragFromHere}>
          Drag {(preview).code} from here…
        </button>
      {/if}
      {#if ghost}
        <button type="button" role="menuitem" class="muted" onclick={cancelPending}>
          Cancel placement
        </button>
      {/if}
      {#if canPaste}
        <div class="sep"></div>
        <button type="button" role="menuitem" onclick={doPasteHere}>
          Paste {eventMenuTitle(clipboard!)} here
        </button>
      {/if}
      {#if !canPlace && !ghost && !canPaste}
        <span class="empty">Right-click an element to edit · build in design bar to place</span>
      {/if}
    {/if}
  </div>
{/if}

<style>
  .menu {
    position: fixed;
    z-index: 200;
    min-width: 200px;
    max-width: 240px;
    max-height: min(80vh, 420px);
    overflow-y: auto;
    padding: 4px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.94);
    backdrop-filter: blur(16px);
    border: 1px solid rgba(185, 215, 234, 0.55);
    box-shadow: 0 12px 32px rgba(46, 74, 99, 0.18);
  }
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 10px 4px;
  }
  .head-label {
    font-size: 13px;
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
  .derived-readonly {
    padding: 4px 6px;
    font-size: 11px;
    font-weight: 500;
    color: var(--ink);
  }
  .menu-hint {
    font-size: 8px;
    color: var(--edge);
    font-weight: 400;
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
  .path-metrics {
    padding: 4px 10px 6px;
    font-size: 9px;
    color: var(--edge);
    line-height: 1.35;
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
  button:hover:not(:disabled) {
    background: rgba(118, 159, 205, 0.15);
  }
  button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  button.muted {
    color: var(--edge);
  }
  button.danger {
    color: #b42318;
  }
  button.danger:hover {
    background: rgba(248, 52, 70, 0.1);
  }
  .empty {
    display: block;
    padding: 8px 10px;
    font-size: 10px;
    line-height: 1.35;
    color: var(--edge);
  }
</style>
