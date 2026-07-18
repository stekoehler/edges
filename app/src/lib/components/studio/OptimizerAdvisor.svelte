<script lang="ts">
  import { CONSENT_UNLOCK_HINT } from '../../governance/consent'
  import { personalizationAllowed } from '../../governance/featureGate'
  import { physicsHintClass } from '../../studio/placementPhysics'
  import { programElementsPlacementComplete } from '../../studio/placement'
  import {
    proposeSlotAlternatives,
    type SlotProposal,
  } from '../../engine/optimizerPropose'
  import { candidatesForSlot } from '../../studio/rosterCandidates'
  import type { AthleteProfile } from '../../types-athlete'
  import type { ProgramDocument, ProgramEvent } from '../../types'

  interface Props {
    doc: ProgramDocument
    profile: AthleteProfile | null
    selectedEvent: ProgramEvent | null
    onApply: (code: string) => void
  }

  let { doc, profile, selectedEvent, onApply }: Props = $props()

  type SortKey = 'delta' | 'absolute' | 'confidence'

  let sortKey = $state<SortKey>('delta')

  const optimizerAllowed = $derived(
    profile != null && personalizationAllowed('OPTIMIZER', profile),
  )

  const candidateCount = $derived.by(() => {
    if (!profile || !selectedEvent?.element) return 0
    return candidatesForSlot(profile, selectedEvent).length
  })

  const proposalResult = $derived.by(() => {
    if (!optimizerAllowed || !profile || !selectedEvent?.element) {
      return { proposals: [] as SlotProposal[], error: null as string | null }
    }
    try {
      return {
        proposals: proposeSlotAlternatives(doc, profile, selectedEvent.id),
        error: null,
      }
    } catch (err) {
      return {
        proposals: [] as SlotProposal[],
        error: err instanceof Error ? err.message : 'Optimizer refused',
      }
    }
  })

  const proposals = $derived(proposalResult.proposals)
  const computeError = $derived(proposalResult.error)

  const placementComplete = $derived(programElementsPlacementComplete(doc))

  const sorted = $derived.by(() => {
    const rows = [...proposals]
    if (sortKey === 'absolute') {
      rows.sort((a, b) => b.absoluteEv - a.absoluteEv || b.deltaEv - a.deltaEv)
    } else if (sortKey === 'confidence') {
      const rank = (c: SlotProposal['confidence']) =>
        ({ assumption: 0, 'single-sample': 1, 'multi-sample-stale': 2, 'multi-sample': 3 })[c]
      rows.sort((a, b) => rank(b.confidence) - rank(a.confidence) || b.deltaEv - a.deltaEv)
    } else {
      rows.sort((a, b) => b.deltaEv - a.deltaEv || b.absoluteEv - a.absoluteEv)
    }
    return rows
  })

  const complianceDeferred = $derived(
    !placementComplete && sorted.length > 0 && sorted.some((row) => row.complianceDeferred),
  )

  function deltaClass(delta: number): string {
    if (delta > 0.05) return 'gain'
    if (delta < -0.05) return 'loss'
    return 'even'
  }

  function confidenceClass(conf: SlotProposal['confidence'], tier: SlotProposal['evTier']): string {
    if (tier === 'base-only') return 'conf-base-only'
    if (conf === 'assumption' || conf === 'single-sample') return 'conf-low'
    if (conf === 'multi-sample-stale') return 'conf-stale'
    return 'conf-solid'
  }

  function tierLabel(tier: SlotProposal['evTier']): string {
    if (tier === 'base-only') return 'generic BV'
    if (tier === 'land-rate') return 'land rate'
    return 'outcome dist'
  }

  function formatDelta(v: number): string {
    const sign = v > 0 ? '+' : ''
    return `${sign}${v.toFixed(2)}`
  }
</script>

<section class="optimizer-advisor">
  <div class="advisor-head">
    <span class="pick-label">Optimizer advisor</span>
    {#if optimizerAllowed && sorted.length}
      <div class="sorts">
        <button
          type="button"
          class:active={sortKey === 'delta'}
          onclick={() => (sortKey = 'delta')}>Δ</button
        >
        <button
          type="button"
          class:active={sortKey === 'absolute'}
          onclick={() => (sortKey = 'absolute')}>EV</button
        >
        <button
          type="button"
          class:active={sortKey === 'confidence'}
          onclick={() => (sortKey = 'confidence')}>conf</button
        >
      </div>
    {/if}
  </div>

  {#if !profile}
    <p class="locked">Load an athlete profile to see personalized suggestions.</p>
  {:else if !optimizerAllowed}
    <p class="locked">
      Consent required for {profile.label}. {CONSENT_UNLOCK_HINT}
    </p>
  {:else if !selectedEvent?.element}
    <p class="locked">Click a protocol row above to see ranked alternatives for that slot.</p>
  {:else if computeError}
    <p class="locked">{computeError}</p>
  {:else if candidateCount === 0}
    <p class="locked">
      No roster entries for this slot — add {selectedEvent.element?.type?.includes('jump')
        ? 'jumps'
        : selectedEvent.element?.type === 'spin'
          ? 'spins'
          : 'steps'} in the Athlete pane.
    </p>
  {:else if !sorted.length}
    <p class="locked">No proposals computed.</p>
  {:else}
    {#if complianceDeferred}
      <p class="defer-note">Place all elements on ice before compliance checks run.</p>
    {/if}
    <ul class="proposal-list">
      {#each sorted as row (row.code)}
        <li>
          <button
            type="button"
            class="proposal {confidenceClass(row.confidence, row.evTier)}"
            class:current={row.code === selectedEvent.element?.code}
            class:illegal={!row.compliant}
            onclick={() => onApply(row.code)}
          >
            <span class="code data">{row.code}</span>
            <span class="delta data {deltaClass(row.deltaEv)}">{formatDelta(row.deltaEv)}</span>
            <span class="abs data">{row.absoluteEv.toFixed(2)}</span>
            <span class="meta-line">
              <span class="tier">{tierLabel(row.evTier)}</span>
              {#if !row.compliant}
                <span class="flag illegal-flag">illegal</span>
              {/if}
              {#if row.physicsSeverity && row.physicsMessage}
                <span class="flag {physicsHintClass(row.physicsSeverity)}">physics</span>
              {/if}
            </span>
          </button>
          {#if row.complianceNote && !row.compliant}
            <p class="note fail-note">{row.complianceNote}</p>
          {/if}
          {#if row.physicsMessage}
            <p class="note {physicsHintClass(row.physicsSeverity ?? 'info')}">{row.physicsMessage}</p>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .optimizer-advisor {
    margin-top: 0;
    padding-top: 8px;
    border-top: none;
  }
  .advisor-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
  }
  .pick-label {
    font-size: 8px;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .sorts {
    display: flex;
    gap: 2px;
  }
  .sorts button {
    padding: 2px 5px;
    font-size: 8px;
    border: 1px solid rgba(185, 215, 234, 0.45);
    background: rgba(255, 255, 255, 0.25);
    border-radius: 3px;
    color: var(--edge);
    cursor: pointer;
  }
  .sorts button.active {
    background: rgba(118, 159, 205, 0.25);
    color: var(--ink);
  }
  .locked {
    font-size: 10px;
    color: var(--edge);
    line-height: 1.4;
    margin: 0;
  }
  .defer-note {
    font-size: 9px;
    color: var(--edge);
    line-height: 1.35;
    margin: 0 0 6px;
    padding: 4px 6px;
    border-radius: 3px;
    background: rgba(90, 107, 138, 0.1);
    border: 1px solid rgba(90, 107, 138, 0.2);
  }
  .proposal-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .proposal {
    display: grid;
    grid-template-columns: 1fr auto auto;
    grid-template-rows: auto auto;
    gap: 2px 8px;
    width: 100%;
    text-align: left;
    padding: 6px 8px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.45);
    cursor: pointer;
  }
  .proposal:hover {
    background: rgba(118, 159, 205, 0.14);
  }
  .proposal.current {
    border-color: rgba(118, 159, 205, 0.85);
    background: rgba(118, 159, 205, 0.12);
  }
  .proposal.illegal {
    opacity: 0.72;
  }
  .proposal.conf-low {
    border-style: dashed;
    background: rgba(255, 255, 255, 0.28);
  }
  .proposal.conf-stale {
    border-style: dotted;
    background: repeating-linear-gradient(
      -45deg,
      rgba(255, 255, 255, 0.35),
      rgba(255, 255, 255, 0.35) 4px,
      rgba(185, 215, 234, 0.12) 4px,
      rgba(185, 215, 234, 0.12) 8px
    );
  }
  .proposal.conf-base-only {
    opacity: 0.65;
    border-style: dashed;
  }
  .code {
    font-size: 11px;
    font-weight: 500;
    grid-row: 1 / 3;
    align-self: center;
  }
  .delta {
    font-size: 11px;
    font-weight: 600;
    justify-self: end;
  }
  .delta.gain {
    color: var(--success, #2d7a4f);
  }
  .delta.loss {
    color: var(--fail, #b33);
  }
  .delta.even {
    color: var(--edge);
  }
  .abs {
    font-size: 9px;
    color: var(--edge);
    justify-self: end;
  }
  .meta-line {
    grid-column: 2 / 4;
    display: flex;
    gap: 6px;
    justify-content: flex-end;
    flex-wrap: wrap;
  }
  .tier {
    font-size: 8px;
    color: var(--edge);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .flag {
    font-size: 7px;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    padding: 1px 4px;
    border-radius: 2px;
    background: rgba(90, 107, 138, 0.12);
  }
  .illegal-flag {
    color: var(--fail, #b33);
    background: rgba(180, 60, 60, 0.1);
  }
  .note {
    margin: 2px 0 0;
    padding-left: 8px;
    font-size: 9px;
    line-height: 1.3;
    color: var(--edge);
  }
  .fail-note {
    color: var(--fail, #b33);
  }
  .physics-warn {
    color: #9a6b00;
  }
  .physics-block {
    color: var(--fail, #b33);
  }
  .physics-info {
    color: var(--edge);
  }
</style>
