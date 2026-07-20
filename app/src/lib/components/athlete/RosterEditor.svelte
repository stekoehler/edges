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
  }

  let { profile, selected = null, onapply }: Props = $props()

  const defaultSuccessRate = $derived(resolveDefaultSuccessRate(profile.planning))
  const rosterPersonalized = $derived(personalizationAllowed('ROSTER_SUCCESS_RATES', profile))
  const repertoireEditable = $derived(personalizationAllowed('ROSTER_REPERTOIRE', profile))

  let jumpsOpen = $state(true)
  let spinsOpen = $state(false)
  let stepsOpen = $state(false)
  let rosterView = $state<'known' | 'rates'>('known')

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
  {#if rosterPersonalized}
    <div class="view-toggle" role="group" aria-label="Roster view">
      <button type="button" class:active={rosterView === 'known'} onclick={() => (rosterView = 'known')}>
        Known
      </button>
      <button type="button" class:active={rosterView === 'rates'} onclick={() => (rosterView = 'rates')}>
        Rates
      </button>
    </div>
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
  .view-toggle {
    display: flex;
    gap: var(--space-1);
    margin-bottom: var(--space-1);
  }
  .view-toggle button {
    height: var(--control-height-chip);
    padding: 0 var(--space-2);
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.25);
    border-radius: var(--control-radius);
    color: var(--edge);
    cursor: pointer;
  }
  .view-toggle button.active {
    color: var(--ink);
    border-color: var(--accent);
    background: rgba(118, 159, 205, 0.18);
  }
  .consent-gate {
    margin: 0 0 4px;
    padding: var(--space-2) 10px;
    font-size: 9px;
    line-height: 1.4;
    color: var(--warn);
    background: var(--surface-warn);
    border: 1px solid var(--border-warn-subtle);
    border-radius: var(--control-radius);
  }
</style>
