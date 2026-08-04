<script lang="ts">
  import { programDesignSpeedMps } from '../../store'
  import {
    computeIceCoverage,
    formatIceCoverageSummary,
    ICE_ZONE_IDS,
    ICE_ZONE_LABELS,
    meetsStretchConstraints,
  } from '../../studio/iceCoverage'
  import { resolveProfile } from '../../data/registry'
  import { personalizationAllowed } from '../../governance/featureGate'
  import type { AthleteProfile } from '../../types-athlete'
  import type { ProgramDocument } from '../../types'

  interface Props {
    doc: ProgramDocument
    profile: AthleteProfile | null
    coverage?: import('../../studio/iceCoverage').IceCoverageResult | null
  }

  let { doc, profile, coverage: coverageProp = undefined }: Props = $props()

  let speedMps = $state(5.5)

  programDesignSpeedMps.subscribe((v) => {
    speedMps = v
  })

  const coverage = $derived(
    coverageProp !== undefined
      ? coverageProp
      : doc.events?.length
        ? computeIceCoverage(doc.events, {
            speedMps,
            musicDurationSec: doc.music?.durationSec,
            requiredSpinCount: resolveProfile(doc)?.spins?.count ?? 0,
          })
        : null,
  )
  const stretchFloorsActive = $derived(personalizationAllowed('STRETCH_FLOORS', profile))
  const stretchCheck = $derived(
    coverage && stretchFloorsActive
      ? meetsStretchConstraints(coverage, {
          minStretchIndex: profile?.planning?.minStretchIndex,
          minZoneFraction: profile?.planning?.minZoneFraction,
        })
      : null,
  )

  function pct(n: number): string {
    return `${(n * 100).toFixed(0)}%`
  }
</script>

<div class="ice-coverage">
  {#if coverage}
    <div class="coverage-head">
      <span class="coverage-index data">{coverage.stretchIndex}</span>
      <span class="coverage-index-label">stretch index</span>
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
      Planning hint from paths + placements — not a judge PCS score.
    </p>
  {:else if doc.events?.length}
    <p class="coverage-empty">Place elements and draw paths to estimate ice coverage.</p>
  {:else}
    <p class="coverage-empty">Add elements to the program to estimate ice coverage.</p>
  {/if}
</div>

<style>
  .ice-coverage {
    min-width: 0;
    container-type: inline-size;
  }
  .coverage-head {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 4px;
  }
  .coverage-index {
    font-size: calc(18px * var(--ui-scale));
    font-weight: 500;
    color: var(--accent-teal);
  }
  .coverage-index-label {
    font-size: var(--type-caption);
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .coverage-summary {
    margin: 0 0 6px;
    font-size: var(--type-sm);
    color: var(--ink);
  }
  .coverage-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    font-size: var(--type-caption);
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
    font-size: var(--type-2xs);
    letter-spacing: 0.3px;
    color: var(--edge);
  }
  .zone-bar {
    height: 4px;
    background: var(--border-frost-subtle);
    border-radius: var(--control-radius-inner);
    overflow: hidden;
  }
  .zone-fill {
    height: 100%;
    background: var(--accent-teal);
    border-radius: var(--control-radius-inner);
    min-width: 1px;
  }
  .coverage-note {
    margin: 6px 0 0;
    font-size: var(--type-caption);
    color: var(--warn);
  }
  .coverage-note.constraint {
    color: var(--status-block);
    font-weight: 500;
  }
  .coverage-disclaimer {
    margin: 8px 0 0;
    font-size: var(--type-micro);
    color: var(--edge);
    line-height: 1.35;
    opacity: 0.9;
  }
  .coverage-empty {
    font-size: var(--type-sm);
    color: var(--edge);
    margin: 0;
  }

  @container (max-width: 360px) {
    .zone-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
