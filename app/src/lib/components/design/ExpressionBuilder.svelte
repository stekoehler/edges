<script lang="ts">
  import { get } from 'svelte/store'
  import {
    applyBuilderToSelected,
    beginPlacementGhost,
    deselectAll,
    placeElementAt,
    program,
  } from '../../store'
  import {
    defaultDurationForToken,
    placementModeForFamily,
    resolveExpressionsCatalogue,
    tokensByFamily,
    type ExpressionBuildDetail,
    type ExpressionFamily,
    type ExpressionToken,
  } from '../../data/expressions'
  import { encodePlacementPayload, PLACEMENT_MIME, resolveStagingPosition } from '../../studio/placement'

  interface Props {
    selected?: string | null
    horizontal?: boolean
    onPreview?: (detail: ExpressionBuildDetail | null) => void
    onBuilt?: (detail: ExpressionBuildDetail) => void
  }

  let { selected = null, horizontal = false, onPreview, onBuilt }: Props = $props()

  type Section = 'moves' | 'beats' | 'poses'
  const SECTION_FAMILY: Record<Section, ExpressionFamily> = {
    moves: 'skating_choreo',
    beats: 'theatrical_intent',
    poses: 'body_pose',
  }
  const SECTION_HINT: Record<Section, string> = {
    moves: 'Skated choreo — fan kick, lunge, hydroblade, spirals. Place on the Movement lane.',
    beats: 'Non-scored theatrical beats — pause, gesture, character moment.',
    poses: 'Held body positions — carriage and pose tokens (v1: rink marker).',
  }

  const cat = resolveExpressionsCatalogue()
  let section = $state<Section>('moves')
  let selectedToken = $state<ExpressionToken | null>(null)
  let customLabel = $state('')
  let durationSec = $state(3)
  let staged = $state(false)
  let dragStarted = $state(false)

  const sectionTokens = $derived(tokensByFamily(cat, SECTION_FAMILY[section]))
  const selectedTokenId = $derived(selectedToken?.id ?? '')

  const built = $derived.by((): ExpressionBuildDetail | null => {
    if (selectedToken) {
      const mode = placementModeForFamily(selectedToken.family)
      return {
        code: selectedToken.label,
        mode,
        expressionId: selectedToken.id,
        durationSec: Math.max(0.5, durationSec),
        focus: selectedToken.focus,
      }
    }
    const label = customLabel.trim()
    if (section === 'beats' && label) {
      return {
        code: label,
        mode: 'theatrical',
        expressionId: 'custom.moment',
        durationSec: Math.max(0.5, durationSec),
        focus: 'inward',
      }
    }
    return null
  })

  const canAdd = $derived(Boolean(built))

  $effect(() => {
    onPreview?.(built)
  })

  function selectToken(token: ExpressionToken | null) {
    selectedToken = token
    customLabel = ''
    if (token) {
      durationSec = defaultDurationForToken(token)
      staged = true
    }
  }

  function onSectionChange(next: Section) {
    section = next
    selectedToken = null
    customLabel = ''
    durationSec = 3
    staged = false
  }

  function onTokenSelect(e: Event) {
    const id = (e.target as HTMLSelectElement).value
    const token = sectionTokens.find((t) => t.id === id) ?? null
    selectToken(token)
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
    if (!selected || !built) return
    applyBuilderToSelected(
      selected,
      built.code,
      built.mode,
      built.mode === 'theatrical'
        ? { intent: built.expressionId, focus: built.focus, durationSec: built.durationSec }
        : undefined,
      built.expressionId,
      built.durationSec,
    )
    onBuilt?.(built)
  }

  function clearEntry() {
    selectedToken = null
    customLabel = ''
    durationSec = 3
    staged = false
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
</script>

<div class="builder" class:horizontal>
  {#if horizontal}
    <div class="expr-inline">
      <button
        type="button"
        class="kind-btn"
        class:active={section === 'moves'}
        title={SECTION_HINT.moves}
        onclick={() => onSectionChange('moves')}
      >
        Moves
      </button>
      <button
        type="button"
        class="kind-btn"
        class:active={section === 'beats'}
        title={SECTION_HINT.beats}
        onclick={() => onSectionChange('beats')}
      >
        Beats
      </button>
      <button
        type="button"
        class="kind-btn"
        class:active={section === 'poses'}
        title={SECTION_HINT.poses}
        onclick={() => onSectionChange('poses')}
      >
        Poses
      </button>
      <span class="sep" aria-hidden="true"></span>
      <select
        class="ui-select token-select"
        value={selectedTokenId}
        onchange={onTokenSelect}
        title={SECTION_HINT[section]}
      >
        <option value="">Pick {section === 'moves' ? 'move' : section === 'beats' ? 'beat' : 'pose'}…</option>
        {#each sectionTokens as token (token.id)}
          <option
            value={token.id}
            title={token.aliases?.length ? `${token.label} · also: ${token.aliases.join(', ')}` : token.label}
          >
            {token.label}
          </option>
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
            if (customLabel.trim()) selectedToken = null
          }}
        />
      {/if}
      <input
        class="data dur-input"
        type="number"
        min="0.5"
        max="30"
        step="0.5"
        bind:value={durationSec}
        title="Duration (seconds)"
        aria-label="Duration (seconds)"
      />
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
      {#if selected}
        <button type="button" class="replace inline-btn" disabled={!canAdd} onclick={replaceSelected}>
          Replace
        </button>
      {/if}
    </div>
  {:else}
    <div class="sections">
      <button
        type="button"
        class:active={section === 'moves'}
        title={SECTION_HINT.moves}
        onclick={() => onSectionChange('moves')}
      >
        Moves
      </button>
      <button
        type="button"
        class:active={section === 'beats'}
        title={SECTION_HINT.beats}
        onclick={() => onSectionChange('beats')}
      >
        Beats
      </button>
      <button
        type="button"
        class:active={section === 'poses'}
        title={SECTION_HINT.poses}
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
            if (customLabel.trim()) selectedToken = null
          }}
        />
      </label>
    {/if}

    <div class="controls">
      <span class="label-field">Duration</span>
      <input
        class="data dur-input"
        type="number"
        min="0.5"
        max="30"
        step="0.5"
        bind:value={durationSec}
      />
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
      {#if selected}
        <button type="button" class="replace inline-btn" disabled={!canAdd} onclick={replaceSelected}>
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
    flex: 1;
    padding: var(--design-tab-pad-y) var(--design-tab-pad-x);
    gap: 0;
    overflow: hidden;
    justify-content: flex-start;
  }
  .builder.horizontal .expr-inline {
    flex: 1;
    min-width: 0;
    min-height: var(--design-labeled-row);
    align-items: flex-end;
  }
  .expr-inline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    padding: 2px 0;
    min-width: 0;
  }
  .kind-btn {
    min-width: 28px;
    height: var(--control-height-chip);
    padding: 0 6px;
    font-size: 11px;
    font-weight: 500;
    line-height: 1;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: var(--control-radius);
    color: var(--ink);
    flex: 0 0 auto;
    cursor: pointer;
    font-family: inherit;
  }
  .kind-btn.active {
    border-color: var(--accent);
    background: rgba(118, 159, 205, 0.22);
  }
  .inline-btn {
    height: var(--control-height-button);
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
  .inline-btn.add:disabled,
  .inline-btn.replace:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .sep {
    width: 1px;
    height: 22px;
    background: rgba(185, 215, 234, 0.45);
    flex: 0 0 auto;
    margin: 0 2px;
  }
  .token-select {
    width: min(180px, 34vw);
    flex: 1 1 120px;
    min-width: 100px;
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
  .field-tag {
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--edge);
    flex: 0 0 auto;
  }
  .custom-input {
    width: min(140px, 28vw);
    flex: 0 1 140px;
    min-width: 100px;
    box-sizing: border-box;
    height: var(--control-height-input);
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
  .dur-input {
    width: 44px;
    height: var(--control-height-input);
    padding: 0 var(--control-padding-x);
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: var(--control-radius);
    font-size: 12px;
    font-weight: 500;
    font-family: inherit;
    flex: 0 0 auto;
  }
  .dur-suffix {
    font-size: 10px;
    color: var(--edge);
    flex: 0 0 auto;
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
