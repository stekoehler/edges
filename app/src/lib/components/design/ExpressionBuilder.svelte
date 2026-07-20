<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { get } from 'svelte/store'
  import {
    applyBuilderToSelected,
    beginPlacementGhost,
    builderReplaceTargetId,
    clearBuilderReplace,
    deselectAll,
    placeElementAt,
    program,
  } from '../../store'
  import {
    defaultDurationForToken,
    expressionTokenGroups,
    EXPRESSION_SECTION_HINTS,
    placementModeForFamily,
    resolveExpressionsCatalogue,
    tokensByFamily,
    type ExpressionBuildDetail,
    type ExpressionFamily,
    type ExpressionSection,
    type ExpressionToken,
  } from '../../data/expressions'
  import { snapDecimal } from '../../studio/decimalStep'
  import { formatDecimal } from '../../studio/formatNumber'
  import { encodePlacementPayload, PLACEMENT_MIME, resolveStagingPosition } from '../../studio/placement'
  import DecimalStepper from './DecimalStepper.svelte'

  const DURATION_STEP = 0.5
  const DURATION_MIN = 0.5
  const DURATION_MAX = 30

  interface Props {
    selected?: string | null
    replaceTargetId?: string | null
    horizontal?: boolean
    section?: ExpressionSection
    onPreview?: (detail: ExpressionBuildDetail | null) => void
    onBuilt?: (detail: ExpressionBuildDetail & { replaced?: boolean }) => void
  }

  let {
    selected = null,
    replaceTargetId = null,
    horizontal = false,
    section = $bindable('moves'),
    onPreview,
    onBuilt,
  }: Props = $props()

  const SECTION_FAMILY: Record<ExpressionSection, ExpressionFamily> = {
    moves: 'skating_choreo',
    beats: 'theatrical_intent',
    poses: 'body_pose',
  }

  const cat = resolveExpressionsCatalogue()
  let selectedToken = $state<ExpressionToken | null>(null)
  let customLabel = $state('')
  let durationSec = $state(3)
  let staged = $state(false)
  let dragStarted = $state(false)

  let dropdownId = $state('')

  const sectionTokens = $derived(tokensByFamily(cat, SECTION_FAMILY[section]))
  const tokenGroups = $derived(expressionTokenGroups(sectionTokens))

  const built = $derived.by((): ExpressionBuildDetail | null => {
    if (selectedToken) {
      const mode = placementModeForFamily(selectedToken.family)
      return {
        code: selectedToken.label,
        mode,
        expressionId: selectedToken.id,
        durationSec: snapDecimal(durationSec, DURATION_STEP, DURATION_MIN, DURATION_MAX),
        focus: selectedToken.focus,
      }
    }
    const label = customLabel.trim()
    if (section === 'beats' && label) {
      return {
        code: label,
        mode: 'theatrical',
        expressionId: 'custom.moment',
        durationSec: snapDecimal(durationSec, DURATION_STEP, DURATION_MIN, DURATION_MAX),
        focus: 'inward',
      }
    }
    return null
  })

  const canAdd = $derived(Boolean(built))

  const replaceTarget = $derived(replaceTargetId ?? selected ?? null)
  const showReplace = $derived(Boolean(replaceTargetId || selected))

  function emitPreview() {
    untrack(() => onPreview?.(built))
  }

  onMount(() => {
    emitPreview()
  })

  onDestroy(() => {
    untrack(() => onPreview?.(null))
  })

  function selectToken(token: ExpressionToken | null) {
    selectedToken = token
    customLabel = ''
    dropdownId = token?.id ?? ''
    if (token) {
      durationSec = defaultDurationForToken(token)
      staged = true
    }
    emitPreview()
  }

  function onSectionChange(next: ExpressionSection) {
    section = next
    selectedToken = null
    customLabel = ''
    dropdownId = ''
    durationSec = 3
    staged = false
    emitPreview()
  }

  function onTokenSelect(e: Event) {
    const id = (e.target as HTMLSelectElement).value
    const token = sectionTokens.find((t) => t.id === id) ?? null
    selectToken(token)
  }

  function onDurationChange(value: number) {
    durationSec = snapDecimal(value, DURATION_STEP, DURATION_MIN, DURATION_MAX)
    emitPreview()
  }

  function payloadFromBuilt(detail: ExpressionBuildDetail) {
    return {
      code: detail.code,
      mode: detail.mode,
      expressionId: detail.expressionId,
      durationSec: detail.durationSec,
      theatrical:
        detail.mode === 'theatrical'
          ? { intent: detail.expressionId, focus: detail.focus, durationSec: detail.durationSec }
          : undefined,
    }
  }

  function stageElement() {
    if (!built) return
    deselectAll()
    const doc = get(program)
    const pos = resolveStagingPosition(doc?.events ?? [])
    placeElementAt(payloadFromBuilt(built), pos)
    onBuilt?.(built)
    clearEntry()
  }

  function replaceSelected() {
    const target = replaceTarget
    if (!target || !built) return
    applyBuilderToSelected(
      target,
      built.code,
      built.mode,
      built.mode === 'theatrical'
        ? { intent: built.expressionId, focus: built.focus, durationSec: built.durationSec }
        : undefined,
      built.expressionId,
      built.durationSec,
    )
    clearBuilderReplace()
    onBuilt?.({ ...built, replaced: true })
    clearEntry()
  }

  function clearEntry() {
    selectedToken = null
    customLabel = ''
    dropdownId = ''
    durationSec = 3
    staged = false
    if (get(builderReplaceTargetId)) clearBuilderReplace()
    emitPreview()
  }

  function armStaged() {
    if (dragStarted || !built) return
    beginPlacementGhost(payloadFromBuilt(built))
  }

  function onStagedDragStart(e: DragEvent) {
    if (!built) return
    dragStarted = true
    e.dataTransfer?.setData(PLACEMENT_MIME, encodePlacementPayload(payloadFromBuilt(built)))
    e.dataTransfer!.effectAllowed = 'copy'
  }

  function onStagedDragEnd() {
    setTimeout(() => {
      dragStarted = false
    }, 0)
  }

  function fmtDur(n: number): string {
    return formatDecimal(n, 1)
  }

  const pickPlaceholder = $derived(
    section === 'moves' ? 'Pick move…' : section === 'beats' ? 'Pick beat…' : 'Pick pose…',
  )
</script>

<div class="builder" class:horizontal>
  {#if horizontal}
    <div class="expr-inline">
      <div class="design-segment-control" role="group" aria-label="Expression type">
        <button
          type="button"
          class="design-segment-btn"
          class:active={section === 'moves'}
          aria-pressed={section === 'moves'}
          onclick={() => onSectionChange('moves')}
        >
          Moves
        </button>
        <button
          type="button"
          class="design-segment-btn"
          class:active={section === 'beats'}
          aria-pressed={section === 'beats'}
          onclick={() => onSectionChange('beats')}
        >
          Beats
        </button>
        <button
          type="button"
          class="design-segment-btn"
          class:active={section === 'poses'}
          aria-pressed={section === 'poses'}
          onclick={() => onSectionChange('poses')}
        >
          Poses
        </button>
      </div>

      <span class="sep" aria-hidden="true"></span>

      <select
        class="ui-select token-select"
        bind:value={dropdownId}
        onchange={onTokenSelect}
        aria-label="Expression catalogue"
      >
        <option value="">{pickPlaceholder}</option>
        {#each tokenGroups as group (group.id)}
          <optgroup label={group.label}>
            {#each group.tokens as token (token.id)}
              <option
                value={token.id}
                title={token.aliases?.length ? `${token.label} · also: ${token.aliases.join(', ')}` : token.label}
              >
                {token.label}
              </option>
            {/each}
          </optgroup>
        {/each}
      </select>

      {#if section === 'beats'}
        <input
          class="custom-input"
          placeholder="Custom label"
          title="Optional custom beat label"
          value={customLabel}
          oninput={(e) => {
            customLabel = (e.target as HTMLInputElement).value
            if (customLabel.trim()) {
              selectedToken = null
              dropdownId = ''
            }
            emitPreview()
          }}
        />
      {/if}

      <span class="sep" aria-hidden="true"></span>

      <div class="dur-stepper">
        <DecimalStepper
          value={durationSec}
          min={DURATION_MIN}
          max={DURATION_MAX}
          step={DURATION_STEP}
          format={fmtDur}
          ariaLabel="Duration"
          title="Duration in 0.5s steps"
          onChange={onDurationChange}
        />
      </div>
      <span class="dur-suffix">s</span>

      <span class="sep" aria-hidden="true"></span>

      <button type="button" class="clear inline-btn" onclick={clearEntry}>Clear</button>
      <button type="button" class="add inline-btn" disabled={!canAdd} onclick={stageElement}>Stage</button>
      {#if showReplace}
        <button
          type="button"
          class="replace inline-btn"
          class:armed={!!replaceTargetId}
          disabled={!canAdd}
          onclick={replaceSelected}
        >
          Replace
        </button>
      {/if}
    </div>
  {:else}
    <div class="sections">
      <button
        type="button"
        class:active={section === 'moves'}
        title={EXPRESSION_SECTION_HINTS.moves}
        onclick={() => onSectionChange('moves')}
      >
        Moves
      </button>
      <button
        type="button"
        class:active={section === 'beats'}
        title={EXPRESSION_SECTION_HINTS.beats}
        onclick={() => onSectionChange('beats')}
      >
        Beats
      </button>
      <button
        type="button"
        class:active={section === 'poses'}
        title={EXPRESSION_SECTION_HINTS.poses}
        onclick={() => onSectionChange('poses')}
      >
        Poses
      </button>
      <span class="count data">{sectionTokens.length}</span>
    </div>

    <div class="chip-grid" role="listbox" aria-label="Expression catalogue">
      {#each sectionTokens as token (token.id)}
        <button
          type="button"
          class="chip"
          class:selected={selectedToken?.id === token.id}
          title={token.aliases?.length ? `${token.label} · also: ${token.aliases.join(', ')}` : token.label}
          onclick={() => selectToken(token)}
        >
          {token.label}
        </button>
      {/each}
    </div>

    {#if section === 'beats'}
      <label class="custom-row">
        <span class="label-field">Custom label</span>
        <input
          class="custom-input"
          placeholder="e.g. Opening suspension"
          value={customLabel}
          oninput={(e) => {
            customLabel = (e.target as HTMLInputElement).value
            if (customLabel.trim()) {
              selectedToken = null
              dropdownId = ''
            }
            emitPreview()
          }}
        />
      </label>
    {/if}

    <div class="controls">
      <span class="label-field">Duration</span>
      <div class="dur-stepper">
        <DecimalStepper
          value={durationSec}
          min={DURATION_MIN}
          max={DURATION_MAX}
          step={DURATION_STEP}
          format={fmtDur}
          ariaLabel="Duration"
          onChange={onDurationChange}
        />
      </div>
      <span class="dur-suffix">s</span>

      {#if staged && canAdd && built}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="staged-chip data glyph-theatrical"
          draggable="true"
          title="Drag onto the rink"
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

      <button type="button" class="clear inline-btn" onclick={clearEntry}>Clear</button>
      <button type="button" class="add inline-btn" disabled={!canAdd} onclick={stageElement}>Stage</button>
      {#if showReplace}
        <button
          type="button"
          class="replace inline-btn"
          class:armed={!!replaceTargetId}
          disabled={!canAdd}
          onclick={replaceSelected}
        >
          Replace
        </button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .builder {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px 12px 10px;
    min-height: 0;
    overflow: auto;
  }
  .builder.horizontal {
    flex: 0 0 auto;
    padding: var(--design-tab-pad-y) var(--design-tab-pad-x);
    gap: 0;
    overflow: hidden;
    justify-content: flex-start;
  }
  .builder.horizontal .expr-inline {
    flex: 1;
    min-width: 0;
    min-height: var(--design-labeled-row);
    align-items: center;
  }
  .expr-inline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }
  .inline-btn {
    height: var(--control-height-chip);
    padding: 0 10px;
    font-size: 10px;
    font-weight: 500;
    border-radius: var(--control-radius);
    cursor: pointer;
    flex: 0 0 auto;
    white-space: nowrap;
    font-family: inherit;
  }
  .inline-btn.clear {
    border: 1px solid rgba(204, 88, 74, 0.65);
    background: transparent;
    color: var(--accent-coral, #cc584a);
  }
  .inline-btn.add {
    border: 1px solid rgba(var(--forest-rgb), 0.55);
    background: rgba(var(--teal-rgb), 0.1);
    color: var(--accent-forest);
  }
  .inline-btn.replace {
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    color: var(--ink);
  }
  .inline-btn.replace.armed {
    border-color: rgba(118, 159, 205, 0.85);
    background: rgba(118, 159, 205, 0.16);
  }
  .inline-btn.add:disabled,
  .inline-btn.replace:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .sep {
    width: 1px;
    height: var(--control-height-chip);
    background: rgba(185, 215, 234, 0.45);
    flex: 0 0 auto;
    margin: 0 2px;
    align-self: center;
  }
  .token-select {
    flex: 1 1 140px;
    min-width: 120px;
    max-width: 220px;
    height: var(--control-height-chip);
    box-sizing: border-box;
  }
  .dur-stepper {
    flex: 0 0 68px;
    width: 68px;
  }
  .dur-stepper :global(.decimal-stepper) {
    width: 100%;
  }
  .dur-suffix {
    font-size: 10px;
    color: var(--edge);
    flex: 0 0 auto;
  }
  .sections {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
  }
  .sections button {
    padding: 4px 9px;
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--edge);
    background: transparent;
    border: 1px solid transparent;
    border-radius: 3px;
    cursor: pointer;
    font-family: inherit;
  }
  .sections button.active {
    color: var(--ink);
    border-color: rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
  }
  .count {
    font-size: 9px;
    color: var(--edge);
    margin-left: auto;
  }
  .chip-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    max-height: 72px;
    overflow-y: auto;
    padding: 2px 0;
  }
  .chip {
    padding: 4px 8px;
    font-size: 10px;
    border: 1px solid rgba(185, 215, 234, 0.5);
    background: rgba(255, 255, 255, 0.32);
    border-radius: 3px;
    color: var(--ink);
    cursor: pointer;
    font-family: inherit;
    line-height: 1.2;
  }
  .chip.selected {
    border-color: rgba(var(--forest-rgb), 0.55);
    background: rgba(var(--teal-rgb), 0.16);
    font-weight: 600;
  }
  .custom-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .label-field {
    font-size: 9px;
    color: var(--edge);
  }
  .custom-input {
    width: min(120px, 22vw);
    flex: 0 1 120px;
    min-width: 88px;
    box-sizing: border-box;
    height: var(--control-height-chip);
    padding: 0 var(--control-padding-x);
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: var(--control-radius);
    font-size: 11px;
    font-family: inherit;
  }
  .custom-row .custom-input {
    flex: 1 1 160px;
    min-width: 120px;
    max-width: 240px;
    width: auto;
  }
  .controls {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .staged-chip {
    padding: 5px 8px;
    border-radius: 4px;
    border: 1px solid rgba(var(--teal-rgb), 0.5);
    background: rgba(var(--teal-rgb), 0.14);
    font-size: 11px;
    font-weight: 600;
    cursor: grab;
    flex: 0 1 auto;
    min-width: 0;
    max-width: 140px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .staged-chip:active {
    cursor: grabbing;
  }
</style>
