<script lang="ts">
  import { CONSENT_UNLOCK_HINT } from '../../governance/consent'
  import { personalizationAllowed } from '../../governance/featureGate'
  import {
    isCompileableTurnEvent,
    isCompiledStepSequence,
    turnCodeFromEvent,
  } from '../../engine/stepSequence'
  import { physicsHintClass } from '../../studio/placementPhysics'
  import { programElementsPlacementComplete } from '../../studio/placement'
  import { candidatesForSlot } from '../../studio/rosterCandidates'
  import {
    proposeSlotAlternatives,
    type SlotProposal,
  } from '../../engine/optimizerPropose'
  import { formatDecimal } from '../../studio/formatNumber'
  import type { AthleteProfile } from '../../types-athlete'
  import type { ProgramDocument, ProgramEvent } from '../../types'

  interface Props {
    doc: ProgramDocument
    profile: AthleteProfile | null
    selectedEvent: ProgramEvent | null
    onApply: (proposal: SlotProposal) => void
    /** Hide section title when wrapped in CollapsibleSection. */
    embedded?: boolean
  }

  let { doc, profile, selectedEvent, onApply, embedded = false }: Props = $props()

  type SortKey = 'delta' | 'absolute' | 'confidence'

  let sortKey = $state<SortKey>('delta')

  const optimizerAllowed = $derived(
    profile != null && personalizationAllowed('OPTIMIZER', profile),
  )

  const isTurnSlot = $derived(!!selectedEvent && isCompileableTurnEvent(selectedEvent))
  const isCompiledContainer = $derived(
    !!selectedEvent?.element &&
      selectedEvent.element.type === 'step_sequence' &&
      isCompiledStepSequence(selectedEvent, doc.events),
  )
  const turnAware = $derived(isTurnSlot || isCompiledContainer)

  const candidateCount = $derived.by(() => {
    if (!profile || !selectedEvent) return 0
    if (turnAware) return 1
    if (!selectedEvent.element) return 0
    return candidatesForSlot(profile, selectedEvent).length
  })

  const proposalResult = $derived.by(() => {
    if (!optimizerAllowed || !profile || !selectedEvent) {
      return { proposals: [] as SlotProposal[], error: null as string | null }
    }
    if (!selectedEvent.element && !isTurnSlot) {
      return { proposals: [] as SlotProposal[], error: null }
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
    if (tier === 'land-rate') return 'success rate'
    return 'outcome dist'
  }

  function confidenceLabel(conf: SlotProposal['confidence']): string {
    if (conf === 'assumption') return 'assumed'
    if (conf === 'single-sample') return 'n=1'
    if (conf === 'multi-sample-stale') return 'stale'
    return 'solid'
  }

  function rowKey(row: SlotProposal, index: number): string {
    const id = row.turnSwap ? `${row.turnSwap.turnEventId}:${row.turnSwap.toCode}` : row.code
    return `${sortKey}:${id}:${index}`
  }

  function formatDelta(v: number): string {
    const sign = v > 0 ? '+' : ''
    return `${sign}${formatDecimal(v)}`
  }

  function proposalLabel(row: SlotProposal): string {
    return row.detail ?? row.code
  }

  function isCurrentProposal(row: SlotProposal): boolean {
    if (!selectedEvent) return false
    if (row.turnSwap && isTurnSlot) {
      return (
        row.turnSwap.turnEventId === selectedEvent.id &&
        row.turnSwap.toCode === turnCodeFromEvent(selectedEvent)
      )
    }
    return row.code === selectedEvent.element?.code
  }
</script>

<section class="optimizer-advisor" class:embedded>
  {#if !embedded}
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
  {/if}

  {#if embedded && optimizerAllowed && sorted.length}
    <div class="sorts embedded-sorts">
      <button type="button" class:active={sortKey === 'delta'} onclick={() => (sortKey = 'delta')}>Δ</button>
      <button type="button" class:active={sortKey === 'absolute'} onclick={() => (sortKey = 'absolute')}>EV</button>
      <button type="button" class:active={sortKey === 'confidence'} onclick={() => (sortKey = 'confidence')}>conf</button>
    </div>
  {/if}

  {#if !profile}
    <p class="locked">Load an athlete profile to see personalized suggestions.</p>
  {:else if !optimizerAllowed}
    <p class="locked">
      Consent required for {profile.label}. {CONSENT_UNLOCK_HINT}
    </p>
  {:else if !selectedEvent || (!selectedEvent.element && !isTurnSlot)}
    <p class="locked">Click a protocol row above to see ranked alternatives for that slot.</p>
  {:else if isTurnSlot && !selectedEvent.stepSequenceRef}
    <p class="locked">
      This turn is not linked to a step sequence — compile turns first to see level-aware
      suggestions.
    </p>
  {:else if computeError}
    <p class="locked">{computeError}</p>
  {:else if candidateCount === 0}
    <p class="locked">
      No roster entries for this slot — add {selectedEvent?.element?.type?.includes('jump')
        ? 'jumps'
        : selectedEvent?.element?.type === 'spin'
          ? 'spins'
          : 'steps'} in the Context pane (Athlete tab).
    </p>
  {:else if !sorted.length}
    <p class="locked">No proposals computed.</p>
  {:else}
    {#if turnAware}
      <p class="defer-note">
        {#if isCompiledContainer}
          Level and BV derive from linked turns — each row swaps one turn.
        {:else}
          Swaps this turn and re-derives the parent step sequence level.
        {/if}
      </p>
    {/if}
    {#if complianceDeferred}
      <p class="defer-note">Place all elements on ice before compliance checks run.</p>
    {/if}
    <ul class="proposal-list">
      {#each sorted as row, i (rowKey(row, i))}
        <li>
          <button
            type="button"
            class="proposal {confidenceClass(row.confidence, row.evTier)}"
            class:current={isCurrentProposal(row)}
            class:illegal={!row.compliant}
            onclick={() => onApply(row)}
          >
            <span class="code data">{proposalLabel(row)}</span>
            {#if sortKey === 'absolute'}
              <span class="primary data">{formatDecimal(row.absoluteEv)}</span>
              <span class="secondary data {deltaClass(row.deltaEv)}">{formatDelta(row.deltaEv)}</span>
            {:else if sortKey === 'confidence'}
              <span class="primary data conf-label">{confidenceLabel(row.confidence)}</span>
              <span class="secondary data {deltaClass(row.deltaEv)}">{formatDelta(row.deltaEv)}</span>
            {:else}
              <span class="primary data {deltaClass(row.deltaEv)}">{formatDelta(row.deltaEv)}</span>
              <span class="secondary data">{formatDecimal(row.absoluteEv)}</span>
            {/if}
            <span class="meta-line">
              {#if row.derivedCode && row.detail}
                <span class="tier">{row.derivedCode}</span>
              {/if}
              <span class="tier">{tierLabel(row.evTier)}</span>
              {#if !row.compliant}
                <span class="flag illegal-flag">illegal</span>
              {/if}
              {#if row.physicsSeverity && row.physicsMessage}
                <span class="flag {physicsHintClass(row.physicsSeverity)}">physics</span>
              {/if}
            </span>
          </button>
          {#if row.bonusNote}
            <p class="note bonus-note">{row.bonusNote}</p>
          {/if}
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
    padding-top: 0;
    border-top: none;
  }
  .optimizer-advisor.embedded {
    padding-top: 4px;
  }
  .embedded-sorts {
    display: flex;
    justify-content: flex-end;
    gap: 2px;
    margin-bottom: 6px;
  }
  .advisor-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
  }
  .pick-label {
    font-size: var(--type-micro);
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
    font-size: var(--type-micro);
    border: 1px solid var(--border-frost-medium);
    background: var(--surface-input-light);
    border-radius: var(--control-radius);
    color: var(--edge);
    cursor: pointer;
  }
  .sorts button.active {
    background: var(--surface-accent-highlight);
    color: var(--text);
  }
  .locked {
    font-size: var(--type-sm);
    color: var(--edge);
    line-height: 1.4;
    margin: 0;
  }
  .defer-note {
    font-size: var(--type-caption);
    color: var(--edge);
    line-height: 1.35;
    margin: 0 0 6px;
    padding: 4px 6px;
    border-radius: var(--control-radius);
    background: var(--surface-neutral-strong);
    border: 1px solid var(--border-neutral);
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
    grid-template-columns: minmax(0, 1fr) auto auto;
    grid-template-rows: auto auto;
    gap: 2px 8px;
    width: 100%;
    min-width: 0;
    text-align: left;
    padding: 6px 8px;
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    background: var(--surface-input-overlay);
    color: var(--text);
    cursor: pointer;
    font-family: inherit;
  }
  .proposal:hover {
    background: var(--hover-accent-row);
  }
  .proposal.current {
    border-color: var(--active-accent-border);
    background: var(--surface-accent-muted);
  }
  .proposal.illegal {
    opacity: 0.72;
  }
  .proposal.conf-low {
    border-style: dashed;
    background: var(--surface-input-glass);
  }
  .proposal.conf-stale {
    border-style: dotted;
    background: repeating-linear-gradient(
      -45deg,
      var(--surface-input),
      var(--surface-input) 4px,
      var(--stripe-frost) 4px,
      var(--stripe-frost) 8px
    );
  }
  .proposal.conf-base-only {
    opacity: 0.65;
    border-style: dashed;
  }
  .code {
    font-size: var(--type-md);
    font-weight: 500;
    grid-row: 1 / 3;
    align-self: center;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .primary {
    font-size: var(--type-md);
    font-weight: 600;
    justify-self: end;
    align-self: end;
  }
  .secondary {
    font-size: var(--type-caption);
    color: var(--edge);
    justify-self: end;
    align-self: start;
  }
  .conf-label {
    font-size: var(--type-caption);
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: var(--text);
  }
  .primary.gain,
  .secondary.gain {
    color: var(--status-success-text);
  }
  .primary.loss,
  .secondary.loss {
    color: var(--status-error);
  }
  .primary.even {
    color: var(--edge);
  }
  .delta {
    font-size: var(--type-md);
    font-weight: 600;
    justify-self: end;
  }
  .delta.gain {
    color: var(--status-success-text);
  }
  .delta.loss {
    color: var(--status-error);
  }
  .delta.even {
    color: var(--edge);
  }
  .abs {
    font-size: var(--type-caption);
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
    font-size: var(--type-micro);
    color: var(--edge);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .flag {
    font-size: var(--type-2xs);
    letter-spacing: 0.6px;
    text-transform: uppercase;
    padding: 1px 4px;
    border-radius: var(--control-radius-inner);
    background: var(--surface-neutral-muted);
  }
  .illegal-flag {
    color: var(--status-error);
    background: var(--surface-error);
  }
  .note {
    margin: 2px 0 0;
    padding-left: 8px;
    font-size: var(--type-caption);
    line-height: 1.3;
    color: var(--edge);
  }
  .fail-note {
    color: var(--status-error);
  }
  .bonus-note {
    color: var(--accent-teal);
  }
  .physics-warn {
    color: var(--status-caution);
  }
  .physics-block {
    color: var(--status-block);
  }
  .physics-info {
    color: var(--edge);
  }
</style>
