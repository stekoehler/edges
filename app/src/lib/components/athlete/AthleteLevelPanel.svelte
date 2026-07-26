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
  import '../contextForm.css'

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

<div class="context-form-grid">
  <label class="context-field">
    <span>Jurisdiction</span>
    <select class="ui-select" {disabled} value={jurisdiction} onchange={onJurisdiction}>
      <option value="">—</option>
      {#each JURISDICTION_OPTIONS as j}
        <option value={j}>{jurisdictionLabel(j)}</option>
      {/each}
    </select>
  </label>
  <label class="context-field">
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
  <label class="context-field context-field--wide">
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
    <div class="pcs-hint context-field--wide">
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
  .context-form-grid {
    grid-column: 1 / -1;
  }
  .pcs-hint {
    margin: 0;
    font-size: var(--type-caption);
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
</style>
