<script lang="ts">
  import {
    isuCategoryOptions,
    JURISDICTION_OPTIONS,
    jurisdictionLabel,
    levelsForAthlete,
    normalizeJurisdiction,
    type JurisdictionId,
  } from '../../studio/ageGroupResolver'
  import { displayPcsBaseline } from '../../studio/pcsDefaults'
  import type { AthleteProfile } from '../../types-athlete'
  import type { ProgramDocument } from '../../types'

  interface Props {
    profile: AthleteProfile
    programSegment?: ProgramDocument['segment']
    disabled?: boolean
    onpatch: (partial: Partial<AthleteProfile>) => void
  }

  let { profile, programSegment, disabled = false, onpatch }: Props = $props()

  const jurisdiction = $derived(
    normalizeJurisdiction(profile.jurisdiction, profile.federation) ?? '',
  )
  const domesticLevels = $derived(levelsForAthlete(profile))
  const isuLevels = $derived(isuCategoryOptions())
  const pcsPreview = $derived(displayPcsBaseline(profile, programSegment))

  function onJurisdiction(e: Event) {
    const value = (e.target as HTMLSelectElement).value as JurisdictionId | ''
    onpatch({
      jurisdiction: value || undefined,
      domesticLevel: undefined,
    })
  }

  function onDomesticLevel(e: Event) {
    const value = (e.target as HTMLSelectElement).value
    onpatch({ domesticLevel: value || undefined })
  }

  function onIsuCategory(e: Event) {
    const value = (e.target as HTMLSelectElement).value
    const planning = profile.planning ? { ...profile.planning } : {}
    if (value && planning.glideSpeedPreset !== 'custom') {
      planning.glideSpeedPreset = 'auto'
      delete planning.glideSpeedMps
    }
    onpatch({
      isuCategory: value || undefined,
      planning,
    })
  }
</script>

<div class="level-grid">
  <label>
    <span>Jurisdiction</span>
    <select class="ui-select" {disabled} value={jurisdiction} onchange={onJurisdiction}>
      <option value="">—</option>
      {#each JURISDICTION_OPTIONS as j}
        <option value={j}>{jurisdictionLabel(j)}</option>
      {/each}
    </select>
  </label>
  <label>
    <span>Domestic level</span>
    <select
      class="ui-select"
      {disabled}
      value={profile.domesticLevel ?? ''}
      onchange={onDomesticLevel}
    >
      <option value="">—</option>
      {#each domesticLevels as level}
        <option value={level.id}>{level.label}</option>
      {/each}
    </select>
  </label>
  <label class="wide">
    <span>ISU category (optional)</span>
    <select
      class="ui-select"
      {disabled}
      value={profile.isuCategory ?? ''}
      onchange={onIsuCategory}
    >
      <option value="">—</option>
      {#each isuLevels as level}
        <option value={level.id}>{level.label}</option>
      {/each}
    </select>
  </label>
  {#if pcsPreview.source !== 'manual'}
    <div class="pcs-hint wide">
      {#if pcsPreview.source === 'unset'}
        <p>Pick a jurisdiction and level to suggest PCS targets, or set your own in Design.</p>
      {:else}
        <p>
          Planning at <strong>{pcsPreview.levelLabel ?? 'this level'}</strong> with estimated PCS
          {pcsPreview.composition} / {pcsPreview.presentation} / {pcsPreview.skatingSkills}
          (composition, presentation, skating skills){#if pcsPreview.source === 'mixed'} — partly overridden in Design{/if}.
          These are rough planning values, not judges' marks.
        </p>
        <p>Adjust PCS in Design. Element requirements on the Program tab use the same level.</p>
      {/if}
    </div>
  {/if}
</div>

<style>
  .level-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    grid-column: 1 / -1;
    min-width: 0;
  }
  .level-grid label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
    min-width: 0;
  }
  .level-grid :global(select.ui-select) {
    width: 100%;
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
  }
  .level-grid label.wide,
  .level-grid .wide {
    grid-column: 1 / -1;
  }
  .pcs-hint {
    margin: 0;
    font-size: 9px;
    line-height: 1.5;
    color: var(--edge);
  }
  .pcs-hint p {
    margin: 0;
  }
  .pcs-hint p + p {
    margin-top: 4px;
  }
  .pcs-hint strong {
    color: var(--blade);
    font-weight: 500;
  }

  @container (max-width: 280px) {
    .level-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
