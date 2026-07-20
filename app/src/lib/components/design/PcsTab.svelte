<script lang="ts">
  import {
    athleteProfile,
    glideSpeedMps,
    program,
    setAthleteProfile,
  } from '../../store'
  import {
    computeIceCoverage,
    formatIceCoverageSummary,
    ICE_ZONE_IDS,
    ICE_ZONE_LABELS,
    meetsStretchConstraints,
  } from '../../studio/iceCoverage'
  import { formatNumber, parseDecimalInput } from '../../studio/formatNumber'
  import { snapDecimal } from '../../studio/decimalStep'
  import { displayPcsBaseline } from '../../studio/pcsDefaults'
  import { personalizationAllowed } from '../../governance/featureGate'
  import type { AthleteProfile, PcsBaseline } from '../../types-athlete'
  import type { ProgramDocument } from '../../types'
  import DecimalStepper from './DecimalStepper.svelte'

  const PCS_STEP = 0.05
  const PCS_COMPONENT_MIN = 0
  const PCS_COMPONENT_MAX = 10
  const PCS_FACTOR_MIN = 0.5
  const PCS_FACTOR_MAX = 3

  interface Props {
    compact?: boolean
  }

  let { compact = false }: Props = $props()

  let profile = $state<AthleteProfile | null>(null)
  let doc = $state<ProgramDocument | null>(null)
  let speedMps = $state(5.5)

  athleteProfile.subscribe((v) => {
    profile = v
  })
  program.subscribe((v) => {
    doc = v
  })
  glideSpeedMps.subscribe((v) => {
    speedMps = v
  })

  const pcs = $derived(displayPcsBaseline(profile, doc?.segment))
  const pcsSource = $derived(pcs.source)
  const stretchFloorsActive = $derived(personalizationAllowed('STRETCH_FLOORS', profile))
  const coverage = $derived(
    doc?.events?.length ? computeIceCoverage(doc.events, { speedMps }) : null,
  )
  const stretchCheck = $derived(
    coverage && stretchFloorsActive
      ? meetsStretchConstraints(coverage, {
          minStretchIndex: profile?.planning?.minStretchIndex,
          minZoneFraction: profile?.planning?.minZoneFraction,
        })
      : null,
  )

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

  function pct(n: number): string {
    return `${(n * 100).toFixed(0)}%`
  }
</script>

<div class="pcs" class:compact>
  {#if profile}
    {#if !compact}
      <h3>Program component score</h3>
      {#if pcsSource !== 'manual'}
        <p class="pcs-source">
          {#if pcsSource === 'unset'}
            No level preset resolved — set PCS manually or add jurisdiction / level on Skater tab.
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

    {#if coverage}
      <section class="coverage" aria-label="Planned ice coverage">
        <div class="coverage-head">
          <span class="coverage-title">Ice coverage (planned)</span>
          <span class="coverage-index data">{coverage.stretchIndex}</span>
        </div>
        <p class="coverage-summary data">{formatIceCoverageSummary(coverage)}</p>
        <div class="coverage-stats">
          <span>Sheet touched {pct(coverage.touchFraction)}</span>
          <span>Paths {pct(coverage.pathCoverage)}</span>
          <span>Blade {coverage.bladeWidthM.toFixed(1)} m</span>
        </div>
        <div class="zone-grid">
          {#each ICE_ZONE_IDS as zone}
            <div class="zone" title="{ICE_ZONE_LABELS[zone]} — {pct(coverage.zoneTime[zone])}">
              <span class="zone-label">{zone.toUpperCase()}</span>
              <div class="zone-bar">
                <div class="zone-fill" style="width:{coverage.zoneTime[zone] * 100}%"></div>
              </div>
            </div>
          {/each}
        </div>
        {#each coverage.notes as note}
          <p class="coverage-note">{note}</p>
        {/each}
        {#if stretchCheck && !stretchCheck.ok}
          {#each stretchCheck.failures as fail}
            <p class="coverage-note constraint">{fail}</p>
          {/each}
        {/if}
        <p class="coverage-disclaimer">
          Planning hint from paths + placements — not a judge PCS score. See docs/ICE_COVERAGE.md.
        </p>
      </section>
    {:else if doc?.events?.length}
      <p class="coverage-empty">Place elements and draw paths to estimate ice coverage.</p>
    {/if}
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
    font-size: 12px;
    font-weight: 500;
    color: var(--ink);
    margin: 0 0 4px;
  }
  .pcs-source {
    margin: 0 0 6px;
    font-size: 9px;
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
    font-size: 9px;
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
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: var(--control-radius);
    font-size: 10px;
    text-align: center;
    color: var(--ink);
    font-family: inherit;
  }
  .field-component :global(.decimal-stepper) {
    width: 100%;
  }
  .coverage {
    border-top: 1px solid rgba(185, 215, 234, 0.45);
    padding-top: 10px;
  }
  .coverage-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 4px;
  }
  .coverage-title {
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .coverage-index {
    font-size: 18px;
    font-weight: 500;
    color: var(--accent-teal);
  }
  .coverage-summary {
    margin: 0 0 6px;
    font-size: 10px;
    color: var(--ink);
  }
  .coverage-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 9px;
    color: var(--edge);
    margin-bottom: 8px;
  }
  .zone-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 4px 6px;
    min-width: 0;
  }
  .zone {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .zone-label {
    font-size: 7px;
    letter-spacing: 0.3px;
    color: var(--edge);
  }
  .zone-bar {
    height: 4px;
    background: rgba(185, 215, 234, 0.35);
    border-radius: 2px;
    overflow: hidden;
  }
  .zone-fill {
    height: 100%;
    background: var(--accent-teal);
    border-radius: 2px;
    min-width: 1px;
  }
  .coverage-note {
    margin: 6px 0 0;
    font-size: 9px;
    color: #9a4500;
  }
  .coverage-note.constraint {
    color: #9a2000;
    font-weight: 500;
  }
  .coverage-disclaimer {
    margin: 8px 0 0;
    font-size: 8px;
    color: var(--edge);
    line-height: 1.35;
    opacity: 0.9;
  }
  .coverage-empty {
    font-size: 10px;
    color: var(--edge);
    margin: 0;
    border-top: 1px solid rgba(185, 215, 234, 0.35);
    padding-top: 8px;
  }
  .empty {
    font-size: 11px;
    color: var(--edge);
    margin: 0;
  }

  @container (max-width: 360px) {
    .zone-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
