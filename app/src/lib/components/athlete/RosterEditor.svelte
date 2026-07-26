<script lang="ts">
  import type { AthleteProfile } from '../../types-athlete'
  import {
    JUMP_COLUMNS,
    JUMP_ROTATIONS,
    SPIN_LEVELS,
    SPIN_TYPES,
    STEP_LEVELS,
    STEP_SEQ_TYPES,
    jumpCode,
    rosterCellState,
  } from '../../studio/rosterGrid'
  import { isJumpCellKnown, resolveJumpCell } from '../../studio/jumpRoster'
  import { resolveDefaultSuccessRate } from '../../studio/rosterSuccess'
  import { CONSENT_UNLOCK_HINT } from '../../governance/consent'
  import { personalizationAllowed } from '../../governance/featureGate'
  import RosterAccordionSection from './RosterAccordionSection.svelte'
  import JumpRosterGrid from './JumpRosterGrid.svelte'
  import SpinRosterGrid from './SpinRosterGrid.svelte'
  import StepRosterGrid from './StepRosterGrid.svelte'

  interface Props {
    profile: AthleteProfile
    selected?: string | null
    onapply?: (code: string) => void
    rosterView?: 'known' | 'rates'
  }

  let { profile, selected = null, onapply, rosterView = 'known' }: Props = $props()

  const defaultSuccessRate = $derived(resolveDefaultSuccessRate(profile.planning))
  const rosterPersonalized = $derived(personalizationAllowed('ROSTER_SUCCESS_RATES', profile))
  const repertoireEditable = $derived(personalizationAllowed('ROSTER_REPERTOIRE', profile))

  let jumpsOpen = $state(true)
  let spinsOpen = $state(false)
  let stepsOpen = $state(false)

  const gridView = $derived(rosterPersonalized ? rosterView : 'known')

  const jumpTotal = JUMP_ROTATIONS.length * JUMP_COLUMNS.length
  const jumpActive = $derived(
    JUMP_ROTATIONS.reduce((n, rot) => {
      return (
        n +
        JUMP_COLUMNS.reduce((m, col) => {
          const resolution = resolveJumpCell(profile.roster.jumps, jumpCode(rot, col.type))
          return m + (isJumpCellKnown(resolution) ? 1 : 0)
        }, 0)
      )
    }, 0),
  )

  const spinTotal = SPIN_TYPES.length * SPIN_LEVELS.length
  const spinActive = $derived(
    profile.roster.spins.filter((e) => rosterCellState(profile.roster.spins, e.code) === 'active')
      .length,
  )

  const stepTotal = STEP_SEQ_TYPES.length * STEP_LEVELS.length
  const stepActive = $derived(
    profile.roster.steps.filter((e) => rosterCellState(profile.roster.steps, e.code) === 'active')
      .length,
  )
</script>

<div class="roster-editor">
  {#if !repertoireEditable}
    <p class="consent-gate">
      Known jumps, spins, and steps are locked. {CONSENT_UNLOCK_HINT} Design grey-out still reads
      existing roster data.
    </p>
  {:else if !rosterPersonalized}
    <p class="consent-gate">
      Land-rates are locked. {CONSENT_UNLOCK_HINT}
    </p>
  {/if}
  <RosterAccordionSection title="Jumps" badge="{jumpActive}/{jumpTotal}" bind:open={jumpsOpen}>
    <JumpRosterGrid
      entries={profile.roster.jumps}
      {defaultSuccessRate}
      {selected}
      {onapply}
      disabled={!repertoireEditable}
      view={gridView}
    />
  </RosterAccordionSection>

  <RosterAccordionSection title="Spins" badge="{spinActive}/{spinTotal}" bind:open={spinsOpen}>
    <SpinRosterGrid entries={profile.roster.spins} {defaultSuccessRate} {onapply} disabled={!repertoireEditable} view={gridView} />
  </RosterAccordionSection>

  <RosterAccordionSection title="Steps" badge="{stepActive}/{stepTotal}" bind:open={stepsOpen}>
    <StepRosterGrid entries={profile.roster.steps} {defaultSuccessRate} {onapply} disabled={!repertoireEditable} view={gridView} />
  </RosterAccordionSection>
</div>

<style>
  .roster-editor {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .consent-gate {
    margin: 0 0 4px;
    padding: var(--space-2) 10px;
    font-size: var(--type-caption);
    line-height: 1.4;
    color: var(--warn);
    background: var(--surface-warn);
    border: 1px solid var(--border-warn-subtle);
    border-radius: var(--control-radius);
  }
</style>
