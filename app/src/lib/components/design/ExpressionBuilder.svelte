<script lang="ts">
  import { onDestroy, onMount, tick, untrack } from 'svelte'
  import { get } from 'svelte/store'
  import {
    applyBuilderToSelected,
    beginPlacementGhost,
    builderReplaceTargetId,
    clearBuilderReplace,
    deselectAll,
    placeElementAt,
  } from '../../store'
  import {
    defaultDurationForToken,
    placementModeForFamily,
    resolveExpressionsCatalogue,
    searchExpressionTokens,
    type ExpressionBuildDetail,
    type ExpressionToken,
  } from '../../data/expressions'
  import { snapDecimal } from '../../studio/decimalStep'
  import { formatDecimal } from '../../studio/formatNumber'
  import { encodePlacementPayload, PLACEMENT_MIME } from '../../studio/placement'
  import { portal } from '../../studio/portalAction'
  import DecimalStepper from './DecimalStepper.svelte'

  const DURATION_STEP = 0.5
  const DURATION_MIN = 0.5
  const DURATION_MAX = 30
  const MAX_RESULTS = 12

  interface Props {
    selected?: string | null
    replaceTargetId?: string | null
    horizontal?: boolean
    onPreview?: (detail: ExpressionBuildDetail | null) => void
    onBuilt?: (detail: ExpressionBuildDetail & { replaced?: boolean }) => void
  }

  let { selected = null, replaceTargetId = null, horizontal = false, onPreview, onBuilt }: Props =
    $props()

  const cat = resolveExpressionsCatalogue()
  let query = $state('')
  let selectedToken = $state<ExpressionToken | null>(null)
  let customChoreoEligible = $state(false)
  let durationSec = $state(3)
  let staged = $state(false)
  let dragStarted = $state(false)

  const results = $derived(
    query.trim() ? searchExpressionTokens(cat, query).slice(0, MAX_RESULTS) : [],
  )
  /** Only offer the custom fallback once nothing in the catalogue matches. */
  const showCustomRow = $derived(query.trim().length > 0 && results.length === 0)
  let dropdownDismissed = $state(false)
  const showDropdown = $derived(!dropdownDismissed && (results.length > 0 || showCustomRow))

  let searchWrapEl: HTMLDivElement | undefined = $state()
  let dropdownEl: HTMLDivElement | undefined = $state()
  let dropdownPos = $state({ left: 0, top: 0, width: 0 })

  function syncDropdownPos() {
    if (!searchWrapEl) return
    const tr = searchWrapEl.getBoundingClientRect()
    const gap = 4
    let top = tr.bottom + gap
    const dh = dropdownEl?.offsetHeight ?? 0
    if (top + dh + 8 > window.innerHeight) top = Math.max(8, tr.top - dh - gap)
    dropdownPos = { left: tr.left, top, width: tr.width }
  }

  function containsDropdownTarget(target: Node | null): boolean {
    if (!target) return false
    return Boolean(searchWrapEl?.contains(target) || dropdownEl?.contains(target))
  }

  function onDocPointerDown(e: PointerEvent) {
    if (!containsDropdownTarget(e.target as Node)) dropdownDismissed = true
  }

  function onDocKey(e: KeyboardEvent) {
    if (e.key === 'Escape') dropdownDismissed = true
  }

  $effect(() => {
    if (!showDropdown) return
    // Re-run (and resync height/position) whenever the result set itself changes shape.
    void results.length
    void showCustomRow
    let cancelled = false
    void (async () => {
      await tick()
      if (cancelled) return
      syncDropdownPos()
    })()
    const onLayout = () => syncDropdownPos()
    window.addEventListener('resize', onLayout)
    window.addEventListener('scroll', onLayout, true)
    document.addEventListener('pointerdown', onDocPointerDown)
    document.addEventListener('keydown', onDocKey)
    return () => {
      cancelled = true
      window.removeEventListener('resize', onLayout)
      window.removeEventListener('scroll', onLayout, true)
      document.removeEventListener('pointerdown', onDocPointerDown)
      document.removeEventListener('keydown', onDocKey)
    }
  })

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
    const label = query.trim()
    if (showCustomRow && label) {
      if (customChoreoEligible) {
        return {
          code: label,
          mode: 'choreo',
          expressionId: label,
          durationSec: snapDecimal(durationSec, DURATION_STEP, DURATION_MIN, DURATION_MAX),
        }
      }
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

  function selectToken(token: ExpressionToken) {
    selectedToken = token
    query = token.label
    durationSec = defaultDurationForToken(token)
    staged = true
    emitPreview()
  }

  function onQueryInput(e: Event) {
    query = (e.target as HTMLInputElement).value
    selectedToken = null
    customChoreoEligible = false
    dropdownDismissed = false
    emitPreview()
  }

  function toggleCustomChoreo() {
    customChoreoEligible = !customChoreoEligible
    emitPreview()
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
    placeElementAt(payloadFromBuilt(built))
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
    query = ''
    selectedToken = null
    customChoreoEligible = false
    dropdownDismissed = false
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
</script>

{#snippet resultRow(token: ExpressionToken)}
  <button
    type="button"
    class="result-row"
    class:selected={selectedToken?.id === token.id}
    title={token.aliases?.length ? `${token.label} · also: ${token.aliases.join(', ')}` : token.label}
    onclick={() => selectToken(token)}
  >
    <span class="result-label">{token.label}</span>
    {#if token.family === 'skating_choreo'}
      <span class="pill pill-choreo">Choreo seq</span>
    {/if}
  </button>
{/snippet}

{#snippet customRow()}
  <div class="result-row custom-row-item">
    <span class="result-label">Use as custom: "{query.trim()}"</span>
    <button
      type="button"
      class="pill pill-choreo pill-toggle"
      class:active={customChoreoEligible}
      aria-pressed={customChoreoEligible}
      title="Counts toward Choreographic Sequence"
      onclick={toggleCustomChoreo}
    >
      Choreo seq
    </button>
  </div>
{/snippet}

<div class="builder" class:horizontal>
  {#if horizontal}
    <div class="expr-inline">
      <div class="search-wrap" bind:this={searchWrapEl}>
        <input
          class="search-input"
          type="text"
          placeholder="Search moves, poses & beats…"
          value={query}
          oninput={onQueryInput}
        />
        {#if showDropdown}
          <div
            bind:this={dropdownEl}
            use:portal
            class="result-dropdown overlay-shell overlay-shell--dropdown"
            style:left="{dropdownPos.left}px"
            style:top="{dropdownPos.top}px"
            style:width="{dropdownPos.width}px"
          >
            {#each results as token (token.id)}
              {@render resultRow(token)}
            {/each}
            {#if showCustomRow}
              {@render customRow()}
            {/if}
          </div>
        {/if}
      </div>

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

      <button type="button" class="clear inline-btn inline-btn--chip btn-error-outline" onclick={clearEntry}>Clear</button>
      <button type="button" class="add inline-btn inline-btn--chip btn-affirm" disabled={!canAdd} onclick={stageElement}>Stage</button>
      {#if showReplace}
        <button
          type="button"
          class="replace inline-btn inline-btn--chip"
          class:armed={!!replaceTargetId}
          disabled={!canAdd}
          onclick={replaceSelected}
        >
          Replace
        </button>
      {/if}
    </div>
  {:else}
    <div class="search-wrap-block">
      <input
        class="search-input search-input-block"
        type="text"
        placeholder="Search moves, poses & beats…"
        value={query}
        oninput={onQueryInput}
      />
      {#if showDropdown}
        <div class="result-list" role="listbox" aria-label="Expression search results">
          {#each results as token (token.id)}
            {@render resultRow(token)}
          {/each}
          {#if showCustomRow}
            {@render customRow()}
          {/if}
        </div>
      {/if}
    </div>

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

      <button type="button" class="clear inline-btn inline-btn--chip btn-error-outline" onclick={clearEntry}>Clear</button>
      <button type="button" class="add inline-btn inline-btn--chip btn-affirm" disabled={!canAdd} onclick={stageElement}>Stage</button>
      {#if showReplace}
        <button
          type="button"
          class="replace inline-btn inline-btn--chip"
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
    overflow: visible;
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
  .sep {
    width: 1px;
    height: var(--control-height-chip);
    background: var(--border-frost-medium);
    flex: 0 0 auto;
    margin: 0 2px;
    align-self: center;
  }
  .search-wrap {
    position: relative;
    flex: 1 1 180px;
    min-width: 140px;
    max-width: 260px;
  }
  .search-wrap-block {
    position: relative;
  }
  .search-input {
    width: 100%;
    height: var(--control-height-chip);
    box-sizing: border-box;
    padding: 0 var(--control-padding-x);
    border: 1px solid var(--border-frost);
    background: var(--surface-input);
    border-radius: var(--control-radius);
    font-size: var(--type-md);
    font-family: inherit;
    color: var(--ink);
  }
  .search-input-block {
    height: var(--control-height-chip);
  }
  .result-dropdown {
    position: fixed;
    z-index: 5000;
    display: flex;
    flex-direction: column;
    gap: 2px;
    /* Cap at ~8 visible rows, then scroll — independent of pane height (portaled). */
    max-height: calc(8 * var(--control-height-chip) + 7 * 2px);
    overflow-y: auto;
    padding: 4px;
    box-sizing: border-box;
    /* This is portaled straight to <body>, escaping the pane's own (transformed) stacking
       context — backdrop-filter can't see "through" that boundary to blur what's underneath,
       so the shared glass overlay tier doesn't actually read clearly here. A solid, always-
       opaque surface sidesteps the problem entirely rather than fighting it. */
    background: var(--ice-surface);
  }
  .result-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-height: calc(8 * var(--control-height-chip) + 7 * 2px);
    overflow-y: auto;
    padding: 2px 0;
  }
  .result-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 5px 8px;
    font-size: var(--type-sm);
    border: 1px solid var(--border-frost-chip);
    background: var(--surface-input-soft);
    border-radius: var(--control-radius);
    color: var(--ink);
    cursor: pointer;
    font-family: inherit;
    line-height: 1.2;
    text-align: left;
    width: 100%;
    box-sizing: border-box;
  }
  .result-row.selected {
    border-color: var(--border-teal-muted);
    background: var(--surface-teal-selected);
    font-weight: 600;
  }
  .result-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .custom-row-item {
    cursor: default;
  }
  .pill {
    flex: 0 0 auto;
    padding: 2px 7px;
    font-size: var(--type-caption);
    font-weight: 600;
    letter-spacing: 0.2px;
    border-radius: var(--control-radius);
    border: 1px solid var(--border-teal-muted);
    background: var(--surface-teal-chip);
    color: var(--ink);
  }
  .pill-toggle {
    cursor: pointer;
    font-family: inherit;
    opacity: 0.5;
  }
  .pill-toggle.active {
    opacity: 1;
  }
  .label-field {
    font-size: var(--type-caption);
    color: var(--edge);
  }
  .dur-stepper {
    flex: 0 0 68px;
    width: 68px;
  }
  .dur-stepper :global(.decimal-stepper) {
    width: 100%;
  }
  .dur-suffix {
    font-size: var(--type-sm);
    color: var(--edge);
    flex: 0 0 auto;
  }
  .controls {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .staged-chip {
    padding: 5px 8px;
    border-radius: var(--control-radius);
    border: 1px solid var(--border-teal-muted);
    background: var(--surface-teal-chip);
    font-size: var(--type-md);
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
