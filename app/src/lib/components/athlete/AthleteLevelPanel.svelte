<script lang="ts">
  import {
    isuCategoryOptions,
    JURISDICTION_OPTIONS,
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
    onpatch({ isuCategory: value || undefined })
  }
</script>

<div class="level-grid">
  <label>
    <span>Jurisdiction</span>
    <select class="ui-select" {disabled} value={jurisdiction} onchange={onJurisdiction}>
      <option value="">—</option>
      {#each JURISDICTION_OPTIONS as j}
        <option value={j}>{j}</option>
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
  <p class="pcs-hint wide">
    PCS planning:
    {#if pcsPreview.source === 'unset'}
      unset — pick a level or enter PCS in Design
    {:else}
      {pcsPreview.levelLabel ?? 'preset'} · Co {pcsPreview.composition} / Pr {pcsPreview.presentation} / Sk {pcsPreview.skatingSkills}
      <span class="assumption">(assumption)</span>
    {/if}
  </p>
</div>

<style>
  .level-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    grid-column: 1 / -1;
  }
  .level-grid label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
  }
  .level-grid label.wide {
    grid-column: 1 / -1;
  }
  .pcs-hint {
    margin: 0;
    font-size: 9px;
    line-height: 1.35;
    color: var(--edge);
  }
  .assumption {
    color: var(--accent-coral, #cc584a);
  }
</style>
