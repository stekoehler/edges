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
  import { formatDecimal, parseDecimalInput } from '../../studio/formatNumber'
  import { displayPcsBaseline } from '../../studio/pcsDefaults'
  import { personalizationAllowed } from '../../governance/featureGate'
  import type { AthleteProfile, PcsBaseline } from '../../types-athlete'
  import type { ProgramDocument } from '../../types'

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

  function updateField(field: keyof PcsBaseline, raw: string) {
    if (!profile) return
    const value = parseDecimalInput(raw)
    if (value == null) return
    const pcsBaseline: PcsBaseline = { ...profile.pcsBaseline, [field]: value }
    setAthleteProfile({ ...profile, pcsBaseline })
  }

  function fmt(n: number | undefined): string {
    if (n == null) return formatDecimal(0)
    return formatDecimal(n)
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
      <label class="field">
        <span>Factor</span>
        <input
          class="data"
          type="text"
          inputmode="decimal"
          value={fmt(pcs.segmentFactor ?? 1.67)}
          onchange={(e) => updateField('segmentFactor', (e.target as HTMLInputElement).value)}
        />
      </label>
      <label class="field">
        <span>Composition</span>
        <input
          class="data"
          type="text"
          inputmode="decimal"
          value={fmt(pcs.composition)}
          onchange={(e) => updateField('composition', (e.target as HTMLInputElement).value)}
        />
      </label>
      <label class="field">
        <span>Presentation</span>
        <input
          class="data"
          type="text"
          inputmode="decimal"
          value={fmt(pcs.presentation)}
          onchange={(e) => updateField('presentation', (e.target as HTMLInputElement).value)}
        />
      </label>
      <label class="field">
        <span>Skating skills</span>
        <input
          class="data"
          type="text"
          inputmode="decimal"
          value={fmt(pcs.skatingSkills)}
          onchange={(e) => updateField('skatingSkills', (e.target as HTMLInputElement).value)}
        />
      </label>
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
    padding: 8px 12px;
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
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    min-width: 0;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
    min-width: 0;
  }
  .field input {
    padding: 5px 7px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 3px;
    font-size: 11px;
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
    .grid,
    .zone-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
