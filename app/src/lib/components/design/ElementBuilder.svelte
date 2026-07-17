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
    TURN_CODES,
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
    hasSpinMatch,
    isJumpTypeKnown,
    isRotationKnown,
    isStepCodeKnown,
    rosterJumpKeys,
    rosterSpins,
  } from '../../rosterIntel'
  import { athleteProfile, beginPlacementGhost, updateElement } from '../../store'
  import { enabledCodes } from '../../types-athlete'
  import type { AthleteProfile } from '../../types-athlete'

  type BuilderMode = 'jump' | 'spin' | 'step'

  interface Props {
    selected?: string | null
    mode?: BuilderMode
    horizontal?: boolean
    showModeTabs?: boolean
    onBuilt?: (detail: { code: string; kind: BuilderMode }) => void
    onPreview?: (code: string) => void
  }

  let {
    selected = null,
    mode = 'jump',
    horizontal = false,
    showModeTabs = true,
    onBuilt,
    onPreview,
  }: Props = $props()

  let profile = $state<AthleteProfile | null>(null)

  let segments = $state<JumpSegment[]>([{}])
  let spin: SpinBuild = $state({})
  let step: StepBuild = $state({ kind: 'sequence' })

  athleteProfile.subscribe((v) => {
    profile = v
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
  ]
  const spinLevels: SpinLevel[] = ['0', 'B', '1', '2', '3', '4']
  const stepLevels: StepLevel[] = ['1', '2', '3', '4']

  const jumpKeys = $derived(rosterJumpKeys(profile?.roster.jumps ?? []))
  const knownSpins = $derived(rosterSpins(profile?.roster.spins ?? []))
  const knownSteps = $derived(enabledCodes(profile?.roster.steps ?? []))
  const rosterActive = $derived(
    jumpKeys.size > 0 || knownSpins.length > 0 || knownSteps.length > 0,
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

  function updateSegment(index: number, patch: Partial<JumpSegment>) {
    segments = segments.map((s, i) => (i === index ? { ...s, ...patch } : s))
  }

  function onRotationsInput(index: number, e: Event) {
    const raw = (e.target as HTMLInputElement).value
    const n = raw === '' ? undefined : clampRotations(Number(raw))
    updateSegment(index, { rotations: n })
  }

  function onTypeSelect(index: number, e: Event) {
    const v = (e.target as HTMLSelectElement).value as JumpType | ''
    updateSegment(index, { type: v || undefined })
  }

  function appendSegment() {
    segments = [...segments, {}]
  }

  function setStepKind(kind: StepKind) {
    step = kind === 'sequence' ? { kind, seqType: step.seqType, level: step.level } : { kind, turn: step.turn }
  }

  function clearEntry() {
    if (mode === 'jump') segments = [{}]
    else if (mode === 'spin') spin = {}
    else step = { kind: step.kind }
  }

  function addElement() {
    if (!canAdd || !builtCode) return
    if (selected) {
      updateElement(selected, { code: builtCode })
      onBuilt?.({ code: builtCode, kind: mode })
      clearEntry()
      return
    }
    beginPlacementGhost({ code: builtCode, mode })
    onBuilt?.({ code: builtCode, kind: mode })
  }

  function spinFeatureClass(active: boolean, partial: SpinBuild): string {
    const unknown = rosterActive && !hasSpinMatch(knownSpins, partial)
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
      !isStepCodeKnown(stepCodePreview, knownSteps),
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
        <button type="button" class="clear" onclick={clearEntry}>Clear</button>
        <button type="button" class="add" disabled={!canAdd} onclick={addElement}>
          {selected ? 'Apply' : 'Place on ice'}
        </button>
      </div>
    </div>
  {/if}

  {#if mode === 'jump'}
    <div class="jump-inline">
      {#each segments as seg, i (i)}
        <input
          class="data rot-input"
          class:unknown={rotUnknown(seg)}
          type="number"
          min="0"
          max="4"
          step="1"
          placeholder="0–4"
          title="Rotations"
          value={seg.rotations ?? ''}
          oninput={(e) => onRotationsInput(i, e)}
        />
        <select
          class="ui-select type-select"
          class:unknown={typeUnknown(seg)}
          value={seg.type ?? ''}
          onchange={(e) => onTypeSelect(i, e)}
        >
          <option value="">Type</option>
          {#each jumpTypes as t}
            <option value={t.id}>{t.label}</option>
          {/each}
        </select>
        {#if i < segments.length - 1}
          <span class="join data">+</span>
        {:else}
          <button type="button" class="plus-btn" title="Add jump to combination" onclick={appendSegment}>+</button>
        {/if}
      {/each}
      {#if horizontal && !showModeTabs}
        <span class="sep"></span>
        <button type="button" class="clear inline-btn" onclick={clearEntry}>Clear</button>
        <button type="button" class="add inline-btn" disabled={!canAdd} onclick={addElement}>
          {selected ? 'Apply' : 'Place on ice'}
        </button>
      {/if}
    </div>
  {:else if mode === 'spin'}
    <div class="spin-inline">
      <button
        type="button"
        class="feat-btn {spinFeatureClass(!!spin.flyIn, { flyIn: true, changeFoot: spin.changeFoot, type: spin.type, level: spin.level })}"
        onclick={() => (spin = { ...spin, flyIn: !spin.flyIn })}
      >
        <span class="feat-code">F</span><span class="feat-hint">Fly-in</span>
      </button>
      <button
        type="button"
        class="feat-btn {spinFeatureClass(!!spin.changeFoot, { flyIn: spin.flyIn, changeFoot: true, type: spin.type, level: spin.level })}"
        onclick={() => (spin = { ...spin, changeFoot: !spin.changeFoot })}
      >
        <span class="feat-code">C</span><span class="feat-hint">Chg foot</span>
      </button>
      <span class="sep"></span>
      {#each spinTypes as t}
        <button
          type="button"
          class="feat-btn {spinTypeClass(t.id)}"
          title={t.hint}
          onclick={() => (spin = { ...spin, type: t.id })}
        >
          <span class="feat-code">{t.label}</span>
        </button>
      {/each}
      <span class="sep"></span>
      {#each spinLevels as lv}
        <button
          type="button"
          class="lv-btn {spinLevelClass(lv)}"
          onclick={() => (spin = { ...spin, level: lv })}
        >{lv}</button>
      {/each}
      {#if horizontal && !showModeTabs}
        <span class="sep"></span>
        <button type="button" class="clear inline-btn" onclick={clearEntry}>Clear</button>
        <button type="button" class="add inline-btn" disabled={!canAdd} onclick={addElement}>
          {selected ? 'Apply' : 'Place on ice'}
        </button>
      {/if}
    </div>
  {:else}
    <div class="step-inline">
      <button
        type="button"
        class="kind-btn"
        class:active={step.kind === 'sequence'}
        onclick={() => setStepKind('sequence')}
      >Seq</button>
      <button
        type="button"
        class="kind-btn"
        class:active={step.kind === 'turn'}
        onclick={() => setStepKind('turn')}
      >Turn</button>
      <span class="sep"></span>
      {#if step.kind === 'sequence'}
        <select
          class="ui-select step-select"
          class:unknown={stepUnknown}
          value={step.seqType ?? ''}
          onchange={(e) => {
            const v = (e.target as HTMLSelectElement).value as StepSeqType | ''
            step = { ...step, seqType: v || undefined }
          }}
        >
          <option value="">Sequence</option>
          {#each STEP_SEQ_TYPES as s}
            <option value={s.id}>{s.label}</option>
          {/each}
        </select>
        <select
          class="ui-select lvl-select"
          class:unknown={stepUnknown}
          value={step.level ?? ''}
          onchange={(e) => {
            const v = (e.target as HTMLSelectElement).value as StepLevel | ''
            step = { ...step, level: v || undefined }
          }}
        >
          <option value="">Lvl</option>
          {#each stepLevels as lv}
            <option value={lv}>{lv}</option>
          {/each}
        </select>
      {:else}
        <select
          class="ui-select step-select wide"
          value={step.turn ?? ''}
          onchange={(e) => {
            const v = (e.target as HTMLSelectElement).value
            step = { ...step, turn: v || undefined }
          }}
        >
          <option value="">Turn</option>
          {#each TURN_CODES as code}
            <option value={code}>{code}</option>
          {/each}
        </select>
      {/if}
      {#if horizontal && !showModeTabs}
        <span class="sep"></span>
        <button type="button" class="clear inline-btn" onclick={clearEntry}>Clear</button>
        <button type="button" class="add inline-btn" disabled={!canAdd} onclick={addElement}>
          {selected ? 'Apply' : 'Place on ice'}
        </button>
      {/if}
    </div>
  {/if}

  {#if rosterActive && mode !== 'step'}
    <p class="roster-hint">Grey = not in athlete repertoire</p>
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
    justify-content: center;
  }
  .builder.horizontal {
    padding: 2px 10px 4px;
    gap: 0;
  }
  .builder.horizontal .jump-inline,
  .builder.horizontal .spin-inline,
  .builder.horizontal .step-inline {
    flex: 1;
    min-width: 0;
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
    font-size: 18px;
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
  .inline-btn {
    height: 28px;
    padding: 0 10px;
    font-size: 10px;
    font-weight: 500;
    border-radius: 3px;
    cursor: pointer;
    flex: 0 0 auto;
    white-space: nowrap;
  }
  .inline-btn.clear {
    border: 1px solid rgba(204, 88, 74, 0.65);
    background: transparent;
    color: var(--accent-coral, #cc584a);
  }
  .inline-btn.add {
    border: 1px solid rgba(46, 77, 12, 0.55);
    background: rgba(46, 77, 12, 0.08);
    color: var(--accent-forest, #2e4d0c);
  }
  .inline-btn.add:disabled {
    opacity: 0.4;
    cursor: default;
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
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.25);
    border-radius: 4px;
    color: var(--ink);
    cursor: pointer;
  }
  .mode-tabs button.active {
    border-color: var(--accent);
    background: rgba(118, 159, 205, 0.2);
  }
  .preview {
    font-size: 20px;
    font-weight: 500;
    line-height: 1.1;
    color: var(--ink);
  }
  .preview.empty {
    color: var(--edge);
    font-size: 16px;
  }
  .jump-inline,
  .spin-inline,
  .step-inline {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    padding: 2px 0;
  }
  .rot-input {
    width: 44px;
    padding: 5px 4px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 3px;
    font-size: 12px;
    font-weight: 500;
    flex: 0 0 auto;
  }
  .rot-input.unknown,
  .type-select.unknown,
  .step-select.unknown,
  .lvl-select.unknown {
    opacity: 0.45;
    border-style: dashed;
  }
  .type-select {
    width: 88px;
    flex: 0 0 auto;
  }
  .step-select {
    width: 100px;
    flex: 0 0 auto;
  }
  .step-select.wide {
    width: 120px;
  }
  .lvl-select {
    width: 56px;
    flex: 0 0 auto;
  }
  .join {
    font-size: 14px;
    font-weight: 500;
    color: var(--edge);
    padding: 0 2px;
    flex: 0 0 auto;
  }
  .plus-btn,
  .kind-btn {
    min-width: 28px;
    height: 28px;
    padding: 0 6px;
    font-size: 11px;
    font-weight: 500;
    line-height: 1;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 3px;
    color: var(--ink);
    flex: 0 0 auto;
    cursor: pointer;
  }
  .kind-btn.active {
    border-color: var(--accent);
    background: rgba(118, 159, 205, 0.22);
  }
  .plus-btn:hover,
  .kind-btn:hover {
    background: rgba(118, 159, 205, 0.15);
  }
  .sep {
    width: 1px;
    height: 22px;
    background: rgba(185, 215, 234, 0.45);
    flex: 0 0 auto;
    margin: 0 2px;
  }
  .feat-btn,
  .lv-btn {
    padding: 4px 8px;
    font-size: 10px;
    font-weight: 500;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 3px;
    color: var(--ink);
    cursor: pointer;
    flex: 0 0 auto;
  }
  .feat-btn {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0;
    padding: 3px 7px;
  }
  .feat-btn.active,
  .lv-btn.active {
    border-color: var(--accent);
    background: rgba(118, 159, 205, 0.22);
  }
  .feat-btn.unknown,
  .lv-btn.unknown {
    opacity: 0.42;
    border-style: dashed;
  }
  .feat-code {
    font-weight: 500;
    font-size: 10px;
  }
  .feat-hint {
    font-size: 7px;
    color: var(--edge);
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  .roster-hint {
    font-size: 8px;
    color: var(--edge);
    margin: 0;
  }
  .actions {
    display: flex;
    gap: 6px;
    margin-top: 4px;
  }
  .actions button {
    padding: 5px 10px;
    font-size: 10px;
    font-weight: 500;
    border-radius: 4px;
    cursor: pointer;
  }
  .clear {
    border: 1px solid rgba(204, 88, 74, 0.65);
    background: transparent;
    color: var(--accent-coral, #cc584a);
  }
  .add {
    border: 1px solid rgba(46, 77, 12, 0.55);
    background: rgba(46, 77, 12, 0.08);
    color: var(--accent-forest, #2e4d0c);
  }
  .add:disabled {
    opacity: 0.4;
    cursor: default;
  }
</style>
