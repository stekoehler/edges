<script lang="ts">
  import {
    placementModeForFamily,
    resolveExpressionsCatalogue,
    tokensByFamily,
    type ExpressionFamily,
    type ExpressionToken,
  } from '../../data/expressions'
  import { derivedBaseValue } from '../../studio/bvDisplay'
  import { snapDecimal } from '../../studio/decimalStep'
  import {
    identityFieldLabel,
    canArmBuilderReplace,
    isDerivedEditTarget,
    resolveEditGrammar,
    type EditFieldId,
    type EditGrammar,
  } from '../../studio/designEditGrammar'
  import { formatDecimal } from '../../studio/formatNumber'
  import { formatGoeSigned, GOE_MAX, GOE_MIN, GOE_STEP, snapGoe } from '../../studio/goeEdit'
  import { stepSequenceContainerPatch, turnCodeFromEvent } from '../../engine/stepSequence'
  import type { StSqLevel } from '../../engine/stepSequence'
  import { outgoingPathOwnerId } from '../../studio/pathDraw'
  import {
    applyBuilderToSelected,
    armBuilderReplace,
    beginPathDrawSession,
    cancelPathDrawSession,
    clearEventPath,
    deleteEvent,
    drawMode,
    pathDrawSession,
    studioConfig,
    updateElement,
    updateEvent,
  } from '../../store'
  import type { BuilderReplaceTab } from '../../store'
  import type { ProgramDocument, ProgramEvent } from '../../types'
  import DecimalStepper from './DecimalStepper.svelte'

  const TIME_STEP = 0.1
  const TIME_MIN = 0
  const DURATION_MIN = 0.1

  interface Props {
    doc: ProgramDocument
    event: ProgramEvent
    onReplaceArm?: (tab: BuilderReplaceTab) => void
  }

  let { doc, event, onReplaceArm }: Props = $props()

  const grammar = $derived(resolveEditGrammar(doc, event))
  const cat = resolveExpressionsCatalogue()
  const canReplace = $derived(Boolean(grammar && canArmBuilderReplace(doc, event)))

  const STSQ_LEVELS: StSqLevel[] = ['B', '2', '3', '4']
  const stsqPatch = $derived(
    grammar?.domain === 'step_sequence'
      ? stepSequenceContainerPatch(doc.events, event.id, doc)
      : null,
  )
  const stsqAutoLevel = $derived(stsqPatch?.autoLevel ?? null)
  const stsqOverride = $derived(event.element?.levelOverride ?? null)

  function setLevelOverride(level: StSqLevel | null) {
    updateElement(event.id, { levelOverride: level ?? undefined })
  }

  function replaceDisabledReason(): string {
    if (isDerivedEditTarget(doc, event)) {
      return 'Code is derived from its linked turns/moves — edit those instead'
    }
    if (event.choreoSequenceRef) {
      return 'Part of a compiled choreo sequence — edit the sequence instead'
    }
    return 'Swap for another element — opens builder tabs'
  }

  const programEndSec = $derived(doc.music?.durationSec ?? 300)

  // Own outgoing leg only — an incoming leg belongs to whichever earlier element owns it,
  // not to this one (each element owns the path that follows it).
  const canEditPath = $derived(Boolean(outgoingPathOwnerId(event.id, doc.events)))
  let autoPathOnPlacement = $state(false)
  studioConfig.subscribe((cfg) => {
    autoPathOnPlacement = cfg.autoPathOnPlacement
  })
  const canDeletePath = $derived(canEditPath && !autoPathOnPlacement)
  const deletePathTitle = $derived(
    !canEditPath
      ? 'No path to remove'
      : autoPathOnPlacement
        ? 'Turn off auto-connect paths in Personalization to delete paths manually'
        : 'Remove blade path',
  )

  let drawing = $state(false)
  let drawSession = $state<{ eventId: string; edit?: boolean } | null>(null)

  drawMode.subscribe((v) => {
    drawing = !!v
  })
  pathDrawSession.subscribe((v) => {
    drawSession = v
  })

  const pathDrawingThisEvent = $derived(
    drawing && drawSession != null && drawSession.eventId === event.id,
  )

  const expressionTokens = $derived.by((): ExpressionToken[] => {
    if (!grammar || grammar.layout !== 'expressive') return []
    const family: ExpressionFamily =
      event.kind === 'choreo'
        ? 'skating_choreo'
        : event.kind === 'pose'
          ? 'body_pose'
          : 'theatrical_intent'
    return tokensByFamily(cat, family)
  })

  function fieldActive(g: EditGrammar, id: EditFieldId): boolean {
    return g.row1.includes(id)
  }

  function codeValue(): string {
    if (grammar?.domain === 'step_turn') return turnCodeFromEvent(event)
    return event.element?.code ?? ''
  }

  function bvNumeric(): number | null {
    if (!event.element) return null
    return derivedBaseValue(codeValue(), doc, event.element.plannedBaseValue)
  }

  function bvDisplay(): string {
    const v = bvNumeric()
    return v != null ? formatDecimal(v) : '—'
  }

  function startReadonly(g: EditGrammar): boolean {
    return g.derived && fieldActive(g, 'start')
  }

  function durationReadonly(g: EditGrammar): boolean {
    return g.derived && fieldActive(g, 'duration')
  }

  function onGoeChange(value: number) {
    if (!event.element) return
    updateElement(event.id, { plannedGOE: snapGoe(value) })
  }

  function onStartChange(value: number) {
    if (grammar && startReadonly(grammar)) return
    updateEvent(event.id, {
      time: { ...event.time, startSec: snapDecimal(value, TIME_STEP, TIME_MIN, programEndSec) },
    })
  }

  function onDurationChange(value: number) {
    if (grammar && durationReadonly(grammar)) return
    const maxDur = Math.max(DURATION_MIN, programEndSec - event.time.startSec)
    updateEvent(event.id, {
      time: {
        ...event.time,
        durationSec: snapDecimal(value, TIME_STEP, DURATION_MIN, maxDur),
      },
    })
  }

  function onLabelInput(e: Event) {
    updateEvent(event.id, { label: (e.target as HTMLInputElement).value })
  }

  function onExpressionSelect(e: Event) {
    const tokenId = (e.target as HTMLSelectElement).value
    const token = expressionTokens.find((t) => t.id === tokenId)
    if (!token) return
    const mode = placementModeForFamily(token.family)
    applyBuilderToSelected(
      event.id,
      token.label,
      mode,
      undefined,
      token.id,
      event.time.durationSec,
    )
  }

  function fmtSec(n: number): string {
    return formatDecimal(n, 1)
  }

  function editPath() {
    if (!canEditPath) return
    beginPathDrawSession(event.id, { edit: true })
  }

  function drawPath() {
    beginPathDrawSession(event.id)
  }

  function cancelDraw() {
    cancelPathDrawSession()
  }

  function deletePath() {
    if (!canDeletePath) return
    clearEventPath(event.id)
  }

  function deleteSelected() {
    deleteEvent(event.id)
  }

  function startReplace() {
    const tab = armBuilderReplace(event.id)
    if (tab) onReplaceArm?.(tab)
  }
</script>

{#if grammar}
  <div class="edit-surface">
    <div class="row1">
      {#if fieldActive(grammar, 'code')}
        <div class="field field-code">
          <span class="label-field">{identityFieldLabel(grammar)}</span>
          <span
            class="display-plain code-identity data"
            title={grammar.domain.replaceAll('_', ' ')}
          >{codeValue() || '—'}</span>
        </div>
      {:else if fieldActive(grammar, 'expression')}
        <div class="field field-code">
          <span class="label-field">{identityFieldLabel(grammar)}</span>
          <select
            class="cell field-input"
            value={event.expressionId ?? ''}
            onchange={onExpressionSelect}
          >
            <option value="">—</option>
            {#each expressionTokens as token (token.id)}
              <option value={token.id}>{token.label}</option>
            {/each}
          </select>
        </div>
      {/if}

      {#if grammar.domain === 'step_sequence'}
        <div class="field field-level">
          <span class="label-field">Level</span>
          <div class="design-segment-control" role="group" aria-label="Step sequence level">
            <button
              type="button"
              class="design-segment-btn"
              class:active={!stsqOverride}
              title={stsqAutoLevel ? `From the placed turns: level ${stsqAutoLevel}` : 'From the placed turns'}
              onclick={() => setLevelOverride(null)}
            >Auto</button>
            {#each STSQ_LEVELS as lv (lv)}
              <button
                type="button"
                class="design-segment-btn"
                class:active={stsqOverride === lv}
                class:warn={stsqOverride === lv && lv !== stsqAutoLevel}
                title={lv === stsqAutoLevel
                  ? `Matches what the turns support`
                  : `Override — turns currently support level ${stsqAutoLevel ?? 'B'}`}
                onclick={() => setLevelOverride(lv)}
              >{lv}</button>
            {/each}
          </div>
        </div>
      {/if}

      {#if fieldActive(grammar, 'bv')}
        <div class="field field-display">
          <span class="label-field">BV</span>
          <span class="display-plain data" title="From catalogue">{bvDisplay()}</span>
        </div>
      {/if}

      {#if fieldActive(grammar, 'goe')}
        <div class="field field-stepper">
          <span class="label-field">GOE</span>
          <DecimalStepper
            value={event.element?.plannedGOE ?? 0}
            min={GOE_MIN}
            max={GOE_MAX}
            step={GOE_STEP}
            format={formatGoeSigned}
            ariaLabel="GOE"
            title="GOE in 0.25 steps from −5 to +5"
            onChange={onGoeChange}
          />
        </div>
      {/if}

      {#if fieldActive(grammar, 'start')}
        <div class="field field-stepper">
          <span class="label-field">Start</span>
          <DecimalStepper
            value={event.time.startSec}
            min={TIME_MIN}
            max={programEndSec}
            step={TIME_STEP}
            format={fmtSec}
            readonly={startReadonly(grammar)}
            editable
            ariaLabel="Start time"
            title="Start (seconds) — click to type a value"
            onChange={onStartChange}
          />
        </div>
      {/if}

      {#if fieldActive(grammar, 'duration')}
        <div class="field field-stepper">
          <span class="label-field">Dur</span>
          <DecimalStepper
            value={event.time.durationSec ?? 1}
            min={DURATION_MIN}
            max={Math.max(DURATION_MIN, programEndSec - event.time.startSec)}
            step={TIME_STEP}
            format={fmtSec}
            readonly={durationReadonly(grammar)}
            editable
            ariaLabel="Duration"
            title="Duration (seconds) — click to type a value"
            onChange={onDurationChange}
          />
        </div>
      {/if}

      {#if fieldActive(grammar, 'label')}
        <div class="field field-label">
          <span class="label-field">Label</span>
          <input class="cell field-input" value={event.label ?? ''} oninput={onLabelInput} />
        </div>
      {/if}

      <span class="sep" aria-hidden="true"></span>
      <div class="edit-actions">
        <button
          type="button"
          class="replace inline-btn"
          disabled={!canReplace}
          title={replaceDisabledReason()}
          onclick={startReplace}
        >
          Replace
        </button>
        <button
          type="button"
          class="path-btn inline-btn"
          class:active={pathDrawingThisEvent}
          title={pathDrawingThisEvent
            ? 'Cancel blade path session'
            : canEditPath
              ? 'Edit blade path points'
              : 'Draw blade path for this event'}
          onclick={() => (pathDrawingThisEvent ? cancelDraw() : canEditPath ? editPath() : drawPath())}
        >
          {pathDrawingThisEvent ? 'Cancel draw' : canEditPath ? 'Edit path' : 'Draw path'}
        </button>
        <button
          type="button"
          class="path-btn inline-btn btn-error-outline"
          disabled={!canDeletePath}
          title={deletePathTitle}
          onclick={deletePath}
        >
          Delete path
        </button>
        <button type="button" class="clear inline-btn btn-error-outline" title="Delete event" onclick={deleteSelected}>
          Delete
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .edit-surface {
    flex: 0 0 auto;
    overflow: hidden;
    padding: var(--design-tab-pad-y) var(--design-tab-pad-x);
  }
  .row1 {
    display: flex;
    flex-wrap: nowrap;
    align-items: flex-end;
    gap: var(--space-2);
    min-width: 0;
    min-height: var(--design-labeled-row);
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }
  .field .label-field {
    font-size: var(--type-micro);
    line-height: 1.1;
    white-space: nowrap;
  }
  .field-code {
    flex: 1 1 88px;
    min-width: 72px;
    max-width: 128px;
  }
  .field-display {
    flex: 0 0 auto;
    min-width: 40px;
  }
  .field-stepper {
    flex: 0 0 76px;
  }
  .field-level {
    flex: 0 0 auto;
  }
  .field-level .design-segment-btn.warn {
    color: var(--warn);
    border-color: var(--warn);
  }
  .field-label {
    flex: 2 1 120px;
    min-width: 96px;
  }
  .cell {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    height: var(--control-height-input);
  }
  .field-input {
    padding: var(--control-padding-y) var(--control-padding-x);
    border: 1px solid var(--border-frost);
    background: var(--surface-input-muted);
    border-radius: var(--control-radius);
    font-size: var(--type-md);
    color: var(--ink);
    font-family: inherit;
  }
  .display-plain {
    display: flex;
    align-items: center;
    min-height: var(--control-height-input);
    font-size: var(--type-md);
    font-weight: 500;
    color: var(--ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .code-identity {
    font-size: var(--type-md-plus);
    font-weight: 600;
  }
  .field-display .display-plain {
    font-size: var(--type-sm);
    font-weight: 500;
    color: var(--edge);
  }
  .field-stepper :global(.decimal-stepper) {
    width: 100%;
  }
  select.field-input {
    cursor: pointer;
  }
  .sep {
    width: 1px;
    height: var(--control-height-chip);
    background: var(--border-frost-medium);
    flex: 0 0 auto;
    margin: 0 2px;
    align-self: center;
  }
  .edit-actions {
    display: flex;
    flex: 0 0 auto;
    gap: var(--space-2);
    align-items: center;
    align-self: flex-end;
    min-height: var(--control-height-input);
  }
  .replace {
    border: 1px solid var(--border-frost-strong);
    background: transparent;
    color: var(--edge);
    font-size: var(--type-caption);
  }
  .replace:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .path-btn {
    border: 1px solid var(--border-frost-strong);
    background: transparent;
    color: var(--edge);
    font-size: var(--type-caption);
  }
  .path-btn:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .path-btn.btn-error-outline {
    border-color: var(--border-error);
    color: var(--status-error);
    background: transparent;
  }
  .path-btn.btn-error-outline:not(:disabled):hover {
    background: var(--surface-error);
  }
</style>
