<script lang="ts">
  import {
    athleteProfile,
    program,
    setAthleteProfile,
  } from '../../store'
  import { formatNumber, parseDecimalInput } from '../../studio/formatNumber'
  import { snapDecimal } from '../../studio/decimalStep'
  import { displayPcsBaseline, segmentFactorForProgram } from '../../studio/pcsDefaults'
  import type { AthleteProfile, PcsBaseline } from '../../types-athlete'
  import type { ProgramDocument } from '../../types'
  import DecimalStepper from './DecimalStepper.svelte'

  const PCS_STEP = 0.05
  const PCS_COMPONENT_MIN = 0
  const PCS_COMPONENT_MAX = 10
  const PCS_FACTOR_MIN = 0.5
  const PCS_FACTOR_MAX = 4

  interface Props {
    compact?: boolean
  }

  let { compact = false }: Props = $props()

  let profile = $state<AthleteProfile | null>(null)
  let doc = $state<ProgramDocument | null>(null)

  athleteProfile.subscribe((v) => {
    profile = v
  })
  program.subscribe((v) => {
    doc = v
  })

  const pcs = $derived(displayPcsBaseline(profile, doc?.segment, segmentFactorForProgram(doc)))
  const pcsSource = $derived(pcs.source)

  function pcsBounds(field: keyof PcsBaseline): { min: number; max: number } {
    if (field === 'segmentFactor') return { min: PCS_FACTOR_MIN, max: PCS_FACTOR_MAX }
    return { min: PCS_COMPONENT_MIN, max: PCS_COMPONENT_MAX }
  }

  function clampPcs(value: number, min: number, max: number): number {
    const clamped = Math.min(max, Math.max(min, value))
    return Math.round(clamped * 100) / 100
  }

  function updatePcsStepped(field: keyof PcsBaseline, value: number) {
    if (!profile || field === 'segmentFactor') return
    const { min, max } = pcsBounds(field)
    const snapped = snapDecimal(value, PCS_STEP, min, max)
    const pcsBaseline: PcsBaseline = { ...profile.pcsBaseline, [field]: snapped }
    setAthleteProfile({ ...profile, pcsBaseline })
  }

  function updatePcsManual(field: keyof PcsBaseline, value: number) {
    if (!profile || field === 'segmentFactor') return
    const { min, max } = pcsBounds(field)
    const pcsBaseline: PcsBaseline = {
      ...profile.pcsBaseline,
      [field]: clampPcs(value, min, max),
    }
    setAthleteProfile({ ...profile, pcsBaseline })
  }

  function updateFactorManual(raw: string) {
    if (!profile) return
    const value = parseDecimalInput(raw)
    if (value == null) return
    const pcsBaseline: PcsBaseline = {
      ...profile.pcsBaseline,
      segmentFactor: clampPcs(value, PCS_FACTOR_MIN, PCS_FACTOR_MAX),
    }
    setAthleteProfile({ ...profile, pcsBaseline })
  }

  function fmtPcs(n: number | undefined): string {
    if (n == null) return '0'
    return formatNumber(n, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
  }
</script>

<div class="pcs" class:compact>
  {#if profile}
    {#if !compact}
      <h3>Program component score</h3>
      {#if pcsSource !== 'manual'}
        <p class="pcs-source">
          {#if pcsSource === 'unset'}
            No level preset resolved — set PCS manually or add jurisdiction / level on Athlete tab.
          {:else}
            Defaults from {pcs.levelLabel ?? profile.ageGroup ?? 'level'} preset (assumption) — edit to override.
          {/if}
        </p>
      {/if}
    {/if}
    <div class="grid">
      <div class="field field-factor">
        <span>Factor</span>
        <input
          class="factor-input data"
          type="text"
          inputmode="decimal"
          value={fmtPcs(pcs.segmentFactor ?? 1.67)}
          title="Segment factor — type to override"
          onchange={(e) => updateFactorManual((e.currentTarget as HTMLInputElement).value)}
        />
      </div>
      <div class="field field-component">
        <span>Composition</span>
        <DecimalStepper
          value={pcs.composition ?? 0}
          min={PCS_COMPONENT_MIN}
          max={PCS_COMPONENT_MAX}
          step={PCS_STEP}
          format={fmtPcs}
          editable
          ariaLabel="Composition"
          title="Step ±0.05 or type an exact value"
          onChange={(v) => updatePcsStepped('composition', v)}
          onManualChange={(v) => updatePcsManual('composition', v)}
        />
      </div>
      <div class="field field-component">
        <span>Presentation</span>
        <DecimalStepper
          value={pcs.presentation ?? 0}
          min={PCS_COMPONENT_MIN}
          max={PCS_COMPONENT_MAX}
          step={PCS_STEP}
          format={fmtPcs}
          editable
          ariaLabel="Presentation"
          title="Step ±0.05 or type an exact value"
          onChange={(v) => updatePcsStepped('presentation', v)}
          onManualChange={(v) => updatePcsManual('presentation', v)}
        />
      </div>
      <div class="field field-component">
        <span>Skating skills</span>
        <DecimalStepper
          value={pcs.skatingSkills ?? 0}
          min={PCS_COMPONENT_MIN}
          max={PCS_COMPONENT_MAX}
          step={PCS_STEP}
          format={fmtPcs}
          editable
          ariaLabel="Skating skills"
          title="Step ±0.05 or type an exact value"
          onChange={(v) => updatePcsStepped('skatingSkills', v)}
          onManualChange={(v) => updatePcsManual('skatingSkills', v)}
        />
      </div>
    </div>
  {:else}
    <p class="empty">Load an athlete profile to edit PCS baseline.</p>
  {/if}
</div>

<style>
  .pcs {
    padding: 10px 12px 14px;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    gap: 10px;
    overflow: auto;
    min-width: 0;
    container-type: inline-size;
  }
  .pcs.compact {
    padding: var(--design-tab-pad-y) var(--design-tab-pad-x);
  }
  h3 {
    font-size: var(--type-md-plus);
    font-weight: 500;
    color: var(--ink);
    margin: 0 0 4px;
  }
  .pcs-source {
    margin: 0 0 6px;
    font-size: var(--type-caption);
    color: var(--edge);
    line-height: 1.35;
  }
  .grid {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 12px;
    min-width: 0;
    min-height: var(--design-labeled-row);
    align-items: end;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: var(--type-caption);
    color: var(--edge);
    flex: 0 0 auto;
  }
  .field-factor {
    width: 52px;
  }
  .field-component {
    width: 76px;
  }
  .factor-input {
    box-sizing: border-box;
    width: 100%;
    height: var(--control-height-input);
    padding: var(--control-padding-y) var(--control-padding-x);
    border: 1px solid var(--border-frost);
    background: var(--surface-input);
    border-radius: var(--control-radius);
    font-size: var(--type-sm);
    text-align: center;
    color: var(--ink);
    font-family: inherit;
  }
  .field-component :global(.decimal-stepper) {
    width: 100%;
  }
  .empty {
    font-size: var(--type-md);
    color: var(--edge);
    margin: 0;
  }
</style>
