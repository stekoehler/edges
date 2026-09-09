<script lang="ts">
  import {
    buildJumpFromSegments,
    buildSpinCode,
    buildStepCode,
    clampRotations,
    segmentsComplete,
    spinBuildComplete,
    stepBuildComplete,
    STEP_SEQ_TYPES,
    type TurnOption,
    type JumpSegment,
    type JumpType,
    type SpinBuild,
    type SpinLevel,
    type SpinType,
    type StepBuild,
    type StepKind,
    type StepLevel,
    type StepSeqType,
  } from '../../elementCode'
  import {
    isJumpTypeKnown,
    isRotationKnown,
    rosterJumpKeys,
  } from '../../rosterIntel'
  import { hasSpinCapability } from '../../studio/spinRoster'
  import { isStepCodeKnown } from '../../studio/stepRoster'
  import { studioConfig } from '../../studio/studioConfig'
  import { resolveTurnsCatalogue, turnStepOptions } from '../../data/registry'
  import { detailOptionTooltip } from '../../studio/turnDisplay'
  import { suggestComboConnectorSegment } from '../../studio/placementPhysics'
  import { athleteProfile, applyBuilderToSelected, beginPlacementGhost, clearBuilderReplace, deselectAll, placeElementAt, program, builderReplaceTargetId } from '../../store'
  import { get } from 'svelte/store'
  import {
    encodePlacementPayload,
    inferEventFromPlacement,
    markerGlyphFromInferred,
    PLACEMENT_MIME,
  } from '../../studio/placement'
  import type { BuilderMode as PlacementMode } from '../../studio/placement'
  import type { AthleteProfile } from '../../types-athlete'
  import DecimalStepper from './DecimalStepper.svelte'

  type BuilderMode = 'jump' | 'spin' | 'step'

  interface Props {
    selected?: string | null
    replaceTargetId?: string | null
    mode?: BuilderMode
    horizontal?: boolean
    showModeTabs?: boolean
    onBuilt?: (detail: { code: string; kind: BuilderMode; replaced?: boolean }) => void
    onPreview?: (code: string) => void
  }

  let {
    selected = null,
    replaceTargetId = null,
    mode = 'jump',
    horizontal = false,
    showModeTabs = true,
    onBuilt,
    onPreview,
  }: Props = $props()

  let profile = $state<AthleteProfile | null>(null)
  let ignoreRosterGating = $state(false)

  let segments = $state<JumpSegment[]>([{ rotations: 1 }])
  let suggestedEulerIndex = $state<number | null>(null)
  let spin: SpinBuild = $state({})
  let step: StepBuild = $state({ kind: 'sequence' })
  let stagedCode = $state<string | null>(null)
  let stagedMode = $state<PlacementMode>('jump')
  let dragStarted = $state(false)

  athleteProfile.subscribe((v) => {
    profile = v
  })
  studioConfig.subscribe((v) => {
    ignoreRosterGating = v.ignoreRosterGating
  })

  const jumpTypes: { id: JumpType; label: string }[] = [
    { id: 'A', label: 'Axel' },
    { id: 'T', label: 'Toe' },
    { id: 'S', label: 'Salchow' },
    { id: 'Lo', label: 'Loop' },
    { id: 'F', label: 'Flip' },
    { id: 'Lz', label: 'Lutz' },
    { id: 'Eu', label: 'Euler' },
  ]
  const spinTypes: { id: SpinType; label: string; hint: string }[] = [
    { id: 'USp', label: 'USp', hint: 'Upright' },
    { id: 'LSp', label: 'LSp', hint: 'Layback' },
    { id: 'CSp', label: 'CSp', hint: 'Camel' },
    { id: 'SSp', label: 'SSp', hint: 'Sit' },
    { id: 'CoSp', label: 'CoSp', hint: 'Combo' },
    { id: 'ChSp', label: 'ChSp', hint: 'Choreo' },
  ]
  const spinLevels: SpinLevel[] = ['0', 'B', '1', '2', '3', '4']
  const stepLevels: StepLevel[] = ['1', '2', '3', '4']

  const jumpKeys = $derived(rosterJumpKeys(profile?.roster.jumps ?? []))
  const spinRoster = $derived(profile?.roster.spins ?? [])
  const stepRoster = $derived(profile?.roster.steps ?? [])
  const turnCatalogue = resolveTurnsCatalogue()
  const turnOptions = $derived(turnCatalogue ? turnStepOptions(turnCatalogue) : [])
  const turnFamilyOptions = $derived(turnOptions.filter((t) => t.family === 'turn'))
  const stepFamilyOptions = $derived(turnOptions.filter((t) => t.family === 'step'))
  let detailFamily = $state<'turn' | 'step'>('turn')
  const detailOptions = $derived(detailFamily === 'turn' ? turnFamilyOptions : stepFamilyOptions)
  const rosterActive = $derived(
    !ignoreRosterGating && (jumpKeys.size > 0 || spinRoster.length > 0 || stepRoster.length > 0),
  )

  const builtCode = $derived.by(() => {
    if (mode === 'jump') return buildJumpFromSegments(segments)
    if (mode === 'spin') return buildSpinCode(spin)
    return buildStepCode(step)
  })

  $effect(() => {
    onPreview?.(builtCode)
  })

  const canAdd = $derived.by(() => {
    if (mode === 'jump') return segmentsComplete(segments)
    if (mode === 'spin') return spinBuildComplete(spin)
    return stepBuildComplete(step)
  })

  const replaceTarget = $derived(replaceTargetId ?? selected ?? null)
  const showReplace = $derived(Boolean(replaceTargetId || selected))

  function updateSegment(index: number, patch: Partial<JumpSegment>) {
    if (index === 0 && patch.type === 'Eu') return
    segments = segments.map((s, i) => (i === index ? { ...s, ...patch } : s))
    if (index === suggestedEulerIndex) suggestedEulerIndex = null
  }

  function typesForSegment(index: number) {
    return index === 0 ? jumpTypes.filter((t) => t.id !== 'Eu') : jumpTypes
  }

  function onTypeChip(index: number, type: JumpType) {
    const seg = segments[index]
    updateSegment(index, { type: seg.type === type ? undefined : type })
  }

  function jumpTypeClass(seg: JumpSegment, type: JumpType, index: number): string {
    const parts = [
      seg.type === type ? 'active' : '',
      typeUnknown({ ...seg, type }) ? 'unknown' : '',
      type === 'Eu' && index === suggestedEulerIndex && seg.type === 'Eu' ? 'suggested' : '',
    ]
    return parts.filter(Boolean).join(' ')
  }

  function onRotationsChange(index: number, value: number) {
    const n = clampRotations(value)
    updateSegment(index, { rotations: n })
  }


  function appendSegment() {
    const completed = segments.filter(
      (s): s is { rotations: number; type: JumpType } =>
        s.type != null && s.rotations != null,
    )
    const connector = suggestComboConnectorSegment(completed)
    const nextIndex = segments.length
    segments = [...segments, connector ?? { rotations: 1 }]
    suggestedEulerIndex = connector?.type === 'Eu' ? nextIndex : null
  }

  function removeLastSegment() {
    if (segments.length <= 1) return
    segments = segments.slice(0, -1)
    if (suggestedEulerIndex != null && suggestedEulerIndex >= segments.length) {
      suggestedEulerIndex = null
    }
  }

  function setStepKind(kind: StepKind) {
    if (kind === 'sequence') {
      step = { kind, seqType: step.seqType, level: step.level }
      return
    }
    step = { kind: 'turn', turn: step.turn }
    syncDetailFamilyFromTurn()
  }

  function syncDetailFamilyFromTurn() {
    if (!step.turn) return
    const opt = turnOptions.find((o) => o.code === step.turn)
    if (opt) detailFamily = opt.family
  }

  function setDetailFamily(family: 'turn' | 'step') {
    detailFamily = family
  }

  function pickSeqType(seqType: StepSeqType) {
    step = { kind: 'sequence', seqType, level: step.level }
  }

  function pickSeqLevel(level: StepLevel) {
    step = { kind: 'sequence', seqType: step.seqType, level }
  }

  function pickDetailCode(opt: TurnOption) {
    detailFamily = opt.family
    step = { kind: 'turn', turn: opt.code }
  }

  function seqChipUnknown(seqType: StepSeqType, level: StepLevel): boolean {
    if (!rosterActive) return false
    return !isStepCodeKnown(`${seqType}${level}`, stepRoster)
  }

  function clearEntry() {
    if (mode === 'jump') {
      segments = [{ rotations: 1 }]
      suggestedEulerIndex = null
    } else if (mode === 'spin') spin = {}
    else step = { kind: step.kind }
    if (get(builderReplaceTargetId)) clearBuilderReplace()
  }

  function stageElement() {
    if (!canAdd || !builtCode) return
    deselectAll()
    placeElementAt({ code: builtCode, mode })
    onBuilt?.({ code: builtCode, kind: mode })
    stagedCode = null
    clearEntry()
  }

  function replaceSelected() {
    const target = replaceTarget
    if (!canAdd || !builtCode || !target) return
    applyBuilderToSelected(target, builtCode, mode)
    clearBuilderReplace()
    onBuilt?.({ code: builtCode, kind: mode, replaced: true })
    clearEntry()
  }

  function onStagedDragStart(e: DragEvent) {
    if (!stagedCode) return
    dragStarted = true
    e.dataTransfer?.setData(PLACEMENT_MIME, encodePlacementPayload({ code: stagedCode, mode: stagedMode }))
    e.dataTransfer!.effectAllowed = 'copy'
  }

  function onStagedDragEnd() {
    setTimeout(() => {
      dragStarted = false
    }, 0)
  }

  function armStaged() {
    if (dragStarted || !stagedCode) return
    beginPlacementGhost({ code: stagedCode, mode: stagedMode })
  }

  const stagedGlyph = $derived(
    stagedCode ? markerGlyphFromInferred(inferEventFromPlacement(stagedCode, stagedMode)) : null,
  )

  function spinFeatureClass(active: boolean, partial: SpinBuild): string {
    const unknown = rosterActive && !hasSpinCapability(spinRoster, partial)
    return [active ? 'active' : '', unknown ? 'unknown' : ''].filter(Boolean).join(' ')
  }

  function spinTypeClass(type: SpinType): string {
    return spinFeatureClass(spin.type === type, {
      flyIn: spin.flyIn,
      changeFoot: spin.changeFoot,
      type,
    })
  }

  function spinLevelClass(level: SpinLevel): string {
    return spinFeatureClass(spin.level === level, {
      flyIn: spin.flyIn,
      changeFoot: spin.changeFoot,
      type: spin.type,
      level,
    })
  }

  function typeUnknown(seg: JumpSegment): boolean {
    return (
      rosterActive &&
      seg.type != null &&
      !isJumpTypeKnown(seg.type, seg.rotations, jumpKeys)
    )
  }

  function rotUnknown(seg: JumpSegment): boolean {
    return (
      rosterActive &&
      seg.rotations != null &&
      !isRotationKnown(seg.rotations, seg.type, jumpKeys)
    )
  }

  const stepCodePreview = $derived(buildStepCode(step))
  const stepUnknown = $derived(
    rosterActive &&
      stepCodePreview !== '' &&
      !isStepCodeKnown(stepCodePreview, stepRoster),
  )
</script>

<div class="builder" class:horizontal>
  {#if showModeTabs}
    <div class="top">
      <div class="mode-tabs">
        <button type="button" class:active={mode === 'jump'}>Jumps</button>
        <button type="button" class:active={mode === 'spin'}>Spins</button>
        <button type="button" class:active={mode === 'step'}>Steps</button>
      </div>
      <div class="preview data" class:empty={!builtCode}>{builtCode || '—'}</div>
      <div class="actions">
        {#if stagedCode}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div
            class="staged-chip data"
            class:glyph-jump={stagedGlyph === 'jump'}
            class:glyph-spin={stagedGlyph === 'spin'}
            class:glyph-step={stagedGlyph === 'step'}
            class:glyph-expressive={stagedGlyph === 'expressive'}
            draggable="true"
            title="Drag onto the rink · click to pick up again"
            onclick={armStaged}
            ondragstart={onStagedDragStart}
            ondragend={onStagedDragEnd}
            role="button"
            tabindex="0"
            onkeydown={(e) => e.key === 'Enter' && armStaged()}
          >
            {stagedCode}
          </div>
        {/if}
        <button type="button" class="clear btn-error-outline" onclick={clearEntry}>Clear</button>
        <button type="button" class="add btn-affirm" disabled={!canAdd} onclick={stageElement}>Stage</button>
        {#if showReplace}
          <button
            type="button"
            class="replace"
            class:armed={!!replaceTargetId}
            disabled={!canAdd}
            title="Replace the selected element's code (does not add a new one)"
            onclick={replaceSelected}
          >
            Replace
          </button>
        {/if}
      </div>
    </div>
  {/if}

  {#if mode === 'jump'}
    <div class="jump-inline">
      {#each segments as seg, i (i)}
        <div class="jump-segment">
          <div class="rot-stepper" class:unknown={rotUnknown(seg)}>
            <DecimalStepper
              value={seg.rotations ?? 1}
              min={1}
              max={4}
              step={1}
              format={(n) => String(Math.round(n))}
              ariaLabel="Rotations"
              title="Rotations (1–4)"
              onChange={(v) => onRotationsChange(i, v)}
            />
          </div>
          <div class="jump-type-chips" role="group" aria-label="Jump type">
            {#each typesForSegment(i) as t (t.id)}
              <button
                type="button"
                class="feat-btn {jumpTypeClass(seg, t.id, i)}"
                title={t.id === 'Eu' ? `${t.label} — connector (e.g. 1Eu between jumps)` : t.label}
                onclick={() => onTypeChip(i, t.id)}
              >
                <span class="feat-code">{t.id === 'Lo' ? 'Lo' : t.id}</span>
              </button>
            {/each}
          </div>
          {#if i < segments.length - 1}
            <span class="join data">+</span>
          {:else if segments.length > 1 && !segmentsComplete([seg])}
            <button
              type="button"
              class="plus-btn minus"
              title="Remove last jump from combination"
              onclick={removeLastSegment}
            >−</button>
          {:else}
            <button type="button" class="plus-btn" title="Add jump to combination" onclick={appendSegment}>+</button>
          {/if}
        </div>
      {/each}
      {#if horizontal && !showModeTabs}
        <span class="sep"></span>
        <button type="button" class="clear inline-btn btn-error-outline" onclick={clearEntry}>Clear</button>
        <button type="button" class="add inline-btn btn-affirm" disabled={!canAdd} onclick={stageElement}>Stage</button>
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
      {/if}
    </div>
  {:else if mode === 'spin'}
    <div class="spin-inline">
      {#if spin.type !== 'ChSp'}
        <div class="spin-cluster">
          <button
            type="button"
            class="feat-btn {spinFeatureClass(!!spin.flyIn, { flyIn: true, changeFoot: spin.changeFoot, type: spin.type, level: spin.level })}"
            title="Fly-in"
            onclick={() => (spin = { ...spin, flyIn: !spin.flyIn })}
          >
            <span class="feat-code">F</span>
          </button>
          <button
            type="button"
            class="feat-btn {spinFeatureClass(!!spin.changeFoot, { flyIn: spin.flyIn, changeFoot: true, type: spin.type, level: spin.level })}"
            title="Change foot"
            onclick={() => (spin = { ...spin, changeFoot: !spin.changeFoot })}
          >
            <span class="feat-code">C</span>
          </button>
        </div>
        <span class="sep"></span>
      {/if}
      <div class="spin-cluster">
        {#each spinTypes as t}
          <button
            type="button"
            class="feat-btn {spinTypeClass(t.id)}"
            title={t.hint}
            onclick={() => (spin = t.id === 'ChSp' ? { type: 'ChSp', level: '1' } : { ...spin, type: t.id })}
          >
            <span class="feat-code">{t.label}</span>
          </button>
        {/each}
      </div>
      {#if spin.type !== 'ChSp'}
        <span class="sep"></span>
        <div class="spin-cluster">
          {#each spinLevels as lv}
            <button
              type="button"
              class="lv-btn {spinLevelClass(lv)}"
              onclick={() => (spin = { ...spin, level: lv })}
            >{lv}</button>
          {/each}
        </div>
      {/if}
      {#if horizontal && !showModeTabs}
        <span class="sep"></span>
        <button type="button" class="clear inline-btn btn-error-outline" onclick={clearEntry}>Clear</button>
        <button type="button" class="add inline-btn btn-affirm" disabled={!canAdd} onclick={stageElement}>Stage</button>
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
      {/if}
    </div>
  {:else}
    <div class="step-inline">
      <div class="step-row">
        <div class="design-segment-control" role="group" aria-label="Step builder mode">
          <button
            type="button"
            class="design-segment-btn"
            class:active={step.kind === 'sequence'}
            aria-pressed={step.kind === 'sequence'}
            onclick={() => setStepKind('sequence')}
          >
            Seq
          </button>
          <button
            type="button"
            class="design-segment-btn"
            class:active={step.kind === 'turn'}
            aria-pressed={step.kind === 'turn'}
            onclick={() => setStepKind('turn')}
          >
            Detail
          </button>
        </div>

        <span class="sep" aria-hidden="true"></span>

        {#if step.kind === 'sequence'}
          <div class="step-chips step-chips-tight" role="group" aria-label="Sequence type">
            {#each STEP_SEQ_TYPES as seq (seq.id)}
              <button
                type="button"
                class="chip data"
                class:current={step.seqType === seq.id}
                class:unknown={step.seqType === seq.id && stepUnknown}
                onclick={() => pickSeqType(seq.id)}
              >
                {seq.id}
              </button>
            {/each}
          </div>
          <span class="sep" aria-hidden="true"></span>
          <div class="step-chips step-chips-tight" role="group" aria-label="Sequence level">
            {#each stepLevels as lv (lv)}
              <button
                type="button"
                class="chip data"
                class:current={step.level === lv}
                class:unknown={step.seqType != null && seqChipUnknown(step.seqType, lv)}
                onclick={() => pickSeqLevel(lv)}
              >
                {lv}
              </button>
            {/each}
          </div>
        {:else}
          <div class="design-segment-control" role="group" aria-label="Detail family">
            <button
              type="button"
              class="design-segment-btn"
              class:active={detailFamily === 'turn'}
              aria-pressed={detailFamily === 'turn'}
              onclick={() => setDetailFamily('turn')}
            >
              Turns
            </button>
            <button
              type="button"
              class="design-segment-btn"
              class:active={detailFamily === 'step'}
              aria-pressed={detailFamily === 'step'}
              onclick={() => setDetailFamily('step')}
            >
              Steps
            </button>
          </div>
          <span class="sep" aria-hidden="true"></span>
          <div class="step-chips" role="listbox" aria-label="Detail codes">
            {#each detailOptions as opt (opt.code)}
              <button
                type="button"
                role="option"
                aria-selected={step.turn === opt.code}
                class="chip data"
                class:current={step.turn === opt.code}
                class:difficult={opt.difficult}
                title={detailOptionTooltip(opt)}
                onclick={() => pickDetailCode(opt)}
              >
                {opt.code}
              </button>
            {/each}
          </div>
        {/if}

        {#if horizontal && !showModeTabs}
          <span class="sep step-actions-sep" aria-hidden="true"></span>
          <button type="button" class="clear inline-btn btn-error-outline" onclick={clearEntry}>Clear</button>
          <button type="button" class="add inline-btn btn-affirm" disabled={!canAdd} onclick={stageElement}>Stage</button>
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
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .builder {
    padding: 6px 12px 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex: 1;
    min-height: 0;
    justify-content: flex-start;
  }
  .builder.horizontal {
    flex: 0 0 auto;
    padding: var(--design-tab-pad-y) var(--design-tab-pad-x);
    gap: 0;
    justify-content: flex-start;
  }
  .builder.horizontal .jump-inline,
  .builder.horizontal .spin-inline,
  .builder.horizontal .step-inline {
    flex: 1;
    min-width: 0;
    min-height: var(--design-labeled-row);
    align-items: center;
  }
  .step-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    width: 100%;
  }
  .step-chips {
    display: flex;
    flex: 1 1 auto;
    gap: 4px;
    min-width: 0;
    flex-wrap: wrap;
    align-content: flex-start;
    align-items: center;
  }
  .step-chips-tight {
    flex: 0 0 auto;
  }
  .step-actions-sep {
    margin-left: auto;
  }
  .step-chips .chip {
    flex: 0 0 auto;
    padding: 3px 7px;
    font-size: var(--type-caption);
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    background: var(--surface-input);
    color: var(--ink);
    cursor: pointer;
    font-family: inherit;
    height: var(--control-height-chip);
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .step-chips .chip:hover {
    background: var(--surface-accent-soft);
  }
  .step-chips .chip.current {
    border-color: var(--active-accent-border);
    background: var(--hover-accent-medium);
    font-weight: 600;
  }
  .step-chips .chip.unknown {
    opacity: 0.42;
    border-style: dashed;
  }
  .step-chips .chip.difficult:not(.current) {
    border-color: var(--border-accent-subtle);
  }
  .builder.horizontal .top {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .builder.horizontal .preview {
    flex: 1;
    min-width: 80px;
    font-size: calc(18px * var(--ui-scale));
    min-height: auto;
  }
  .builder.horizontal .actions {
    margin: 0;
    flex: 0 0 auto;
  }
  .builder.horizontal .actions button {
    flex: 0 0 auto;
    min-width: 56px;
  }
  .builder.horizontal:not(:has(.mode-tabs)) .top {
    justify-content: flex-end;
  }
  .top {
    display: contents;
  }
  .mode-tabs {
    display: flex;
    gap: 4px;
    flex: 0 0 auto;
  }
  .mode-tabs button {
    padding: 4px 10px;
    font-size: var(--type-caption);
    font-weight: 500;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    border: 1px solid var(--border-frost);
    background: var(--surface-input-light);
    border-radius: var(--control-radius);
    color: var(--ink);
    cursor: pointer;
  }
  .mode-tabs button.active {
    border-color: var(--accent);
    background: var(--surface-accent-soft);
  }
  .preview {
    font-size: calc(20px * var(--ui-scale));
    font-weight: 500;
    line-height: 1.1;
    color: var(--ink);
  }
  .preview.empty {
    color: var(--edge);
    font-size: var(--type-xl);
  }
  .jump-inline,
  .spin-inline,
  .step-inline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    padding: 2px 0;
    min-width: 0;
  }
  .spin-cluster {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    flex: 0 0 auto;
  }
  .jump-segment {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
    flex: 0 0 auto;
    padding: 2px 4px;
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    background: color-mix(in oklab, var(--surface-input) 55%, transparent);
  }
  .jump-type-chips {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    flex: 0 0 auto;
  }
  .feat-btn.suggested {
    border-color: var(--accent);
    box-shadow: 0 0 0 1px color-mix(in oklab, var(--accent) 45%, transparent);
  }
  .rot-stepper {
    flex: 0 0 68px;
    width: 68px;
    min-width: 68px;
  }
  .rot-stepper.unknown :global(.decimal-stepper) {
    border-color: var(--border-coral-strong);
    background: var(--surface-coral-select);
  }
  .rot-stepper :global(.decimal-stepper) {
    width: 100%;
  }
  .join {
    font-size: var(--type-lg);
    font-weight: 500;
    color: var(--edge);
    padding: 0 2px;
    flex: 0 0 auto;
  }
  .plus-btn {
    min-width: var(--control-height-chip);
    height: var(--control-height-chip);
    padding: 0 6px;
    font-size: var(--type-md);
    font-weight: 500;
    line-height: 1;
    border: 1px solid var(--border-frost);
    background: var(--surface-input);
    border-radius: var(--control-radius);
    color: var(--ink);
    flex: 0 0 auto;
    cursor: pointer;
  }
  .plus-btn:hover {
    background: var(--hover-accent-subtle);
  }
  .plus-btn.minus {
    color: var(--status-error);
    border-color: color-mix(in oklab, var(--status-error) 35%, var(--border-frost));
  }
  .plus-btn.minus:hover {
    background: color-mix(in oklab, var(--status-error) 12%, var(--surface-input));
  }
  .sep {
    width: 1px;
    height: var(--control-height-chip);
    background: var(--border-frost-medium);
    flex: 0 0 auto;
    margin: 0 2px;
    align-self: center;
  }
  .feat-btn,
  .lv-btn {
    height: var(--control-height-chip);
    min-width: var(--control-height-chip);
    padding: 0 var(--space-2);
    font-size: var(--type-sm);
    font-weight: 500;
    border: 1px solid var(--border-frost);
    background: var(--surface-input);
    border-radius: var(--control-radius);
    color: var(--ink);
    cursor: pointer;
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .feat-btn.active,
  .lv-btn.active {
    border-color: var(--accent);
    background: var(--hover-accent-medium);
  }
  .feat-btn.unknown,
  .lv-btn.unknown {
    opacity: 0.42;
    border-style: dashed;
  }
  .feat-code {
    font-weight: 500;
    font-size: var(--type-sm);
  }
  .actions {
    display: flex;
    gap: 6px;
    margin-top: 4px;
  }
  .actions button {
    padding: 5px 10px;
    font-size: var(--type-sm);
    font-weight: 500;
    border-radius: var(--control-radius);
    cursor: pointer;
  }
  .clear {
    min-height: var(--control-height-button);
    padding: 0 10px;
    font-size: var(--type-sm);
    border-radius: var(--control-radius);
    cursor: pointer;
  }
  .add {
    min-height: var(--control-height-button);
    padding: 0 10px;
    font-size: var(--type-sm);
    border-radius: var(--control-radius);
    cursor: pointer;
  }
  .add:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .replace {
    border: 1px solid var(--border-frost-strong);
    background: transparent;
    color: var(--edge);
    font-size: var(--type-caption);
  }
  .replace.armed,
  .inline-btn.replace.armed {
    border-color: var(--active-accent-border);
    background: var(--surface-accent-focused);
    color: var(--ink);
  }
  .staged-chip {
    flex: 1;
    min-width: 0;
    padding: 5px 8px;
    font-size: var(--type-md);
    font-weight: 600;
    border-radius: var(--control-radius);
    border: 1px solid var(--border-accent);
    background: var(--surface-accent-focused);
    color: var(--ink);
    cursor: grab;
    text-align: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .staged-chip.glyph-step {
    border-color: var(--border-sage);
    background: var(--surface-sage);
  }
  .staged-chip:active {
    cursor: grabbing;
  }
</style>
