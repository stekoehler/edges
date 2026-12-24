<script lang="ts">
  import { scoreProgram } from '../../engine/programScore'
  import { formatDecimal } from '../../studio/formatNumber'
  import type { AthleteProfile } from '../../types-athlete'
  import type { ProgramDocument } from '../../types'

  interface Props {
    doc: ProgramDocument
    profile: AthleteProfile | null
  }

  let { doc, profile }: Props = $props()

  const forecast = $derived(scoreProgram(doc, profile))

  const fmt = formatDecimal

  const pcsLabel = $derived.by(() => {
    if (forecast.pcsSource === 'manual') return 'coach baseline'
    if (forecast.pcsSource === 'mixed') return 'preset + edits'
    if (forecast.pcsSource === 'unset') return 'PCS unset — set baseline'
    if (forecast.pcsSource === 'transported') return 'carried from export — no athlete attached'
    if (forecast.pcsSource === 'compliance-default') return 'program default — no athlete attached'
    if (profile?.isuCategory) return `${profile.isuCategory} preset`
    if (profile?.domesticLevel) return `${profile.domesticLevel} preset`
    return profile?.ageGroup ? `${profile.ageGroup} preset` : 'age preset'
  })

  const varietyLine = $derived.by(() => {
    if (forecast.bonuses.varietyJump > 0) {
      return `TES includes +${fmt(forecast.bonuses.varietyJump)} variety jump bonus`
    }
    const progress = forecast.varietyProgress
    if (!progress || progress.missing.length === 0) return null
    return `Variety bonus: ${progress.present.length}/${progress.required.length} types — missing ${progress.missing.join(', ')} (+2.0 available)`
  })
  const achievementLine = $derived.by(() => {
    if (forecast.bonuses.achievement > 0) {
      return `TES includes +${fmt(forecast.bonuses.achievement)} achievement bonus`
    }
    const progress = forecast.achievementProgress
    if (!progress || progress.earned >= progress.maxTotal) return null
    return `Achievement bonus: +${fmt(progress.earned)}/${fmt(progress.maxTotal)} earned`
  })
</script>

<div class="score-forecast">
  <div class="tss-hero">
    <span class="tss-label">TSS</span>
    <span class="tss-value data">{fmt(forecast.tss)}</span>
  </div>
  <div class="equation data">
    <span class="part">
      <span class="part-label">TES</span>
      <span class="part-value">{fmt(forecast.tes)}</span>
    </span>
    <span class="op">+</span>
    <span class="part">
      <span class="part-label">PCS</span>
      <span class="part-value">{fmt(forecast.pcs)}</span>
    </span>
    <span class="op">=</span>
    <span class="part total">
      <span class="part-label">TSS</span>
      <span class="part-value">{fmt(forecast.tss)}</span>
    </span>
  </div>
  <p class="pcs-meta">
    PCS ({pcsLabel}): Co {formatDecimal(forecast.pcsComponents.composition)} · Pr
    {formatDecimal(forecast.pcsComponents.presentation)} · Sk
    {formatDecimal(forecast.pcsComponents.skatingSkills)} × factor
    {formatDecimal(forecast.pcsComponents.segmentFactor)}
  </p>
  {#if varietyLine}
    <p class="variety-meta">{varietyLine}</p>
  {/if}
  {#if achievementLine}
    <p class="variety-meta">{achievementLine}</p>
  {/if}
  <p class="hint">Planned scores — BV + GOE per element, with the second-half bonus and repeated-jump reduction; PCS from athlete baseline. No deductions.</p>
</div>

<style>
  .score-forecast {
    padding: 4px 0 2px;
    min-width: 0;
  }
  .tss-hero {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 8px;
  }
  .tss-label {
    font-size: var(--type-caption);
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--edge);
    font-weight: 600;
  }
  .tss-value {
    font-size: calc(28px * var(--ui-scale));
    font-weight: 600;
    color: var(--ink);
    line-height: 1;
    letter-spacing: -0.02em;
  }
  .equation {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 10px;
    font-size: var(--type-base);
    font-weight: 500;
    color: var(--ink);
    margin-bottom: 6px;
  }
  .part {
    display: inline-flex;
    align-items: baseline;
    gap: 4px;
  }
  .part-label {
    font-size: var(--type-micro);
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--edge);
    font-weight: 500;
  }
  .part-value {
    font-size: var(--type-lg);
    font-weight: 600;
  }
  .part.total .part-value {
    color: var(--accent-teal);
  }
  .op {
    font-size: var(--type-md-plus);
    color: var(--edge);
    font-weight: 400;
  }
  .pcs-meta {
    margin: 0 0 4px;
    font-size: var(--type-caption);
    color: var(--edge);
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .variety-meta {
    margin: 0 0 4px;
    font-size: var(--type-caption);
    color: var(--accent-teal);
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .hint {
    margin: 0;
    font-size: var(--type-micro);
    color: var(--edge);
    opacity: 0.85;
    line-height: 1.3;
  }
</style>
