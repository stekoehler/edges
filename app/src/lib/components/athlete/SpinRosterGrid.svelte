<script lang="ts">
  import { setRosterSuccessRate, toggleRosterKnown } from '../../store'
  import type { RosterEntry } from '../../types-athlete'
  import { isRosterCodeKnown } from '../../studio/jumpRoster'
  import { DEFAULT_SUCCESS_RATE, entrySuccessRate } from '../../studio/rosterSuccess'
  import { openRosterSuccessMenu } from '../../studio/rosterSuccessMenu'
  import { SPIN_LEVELS, SPIN_TYPES, otherSpinEntries, rosterCellState, spinCode } from '../../studio/rosterGrid'
  import RosterMatrixCell from './RosterMatrixCell.svelte'

  interface Props {
    entries: RosterEntry[]
    defaultSuccessRate?: number
    onapply?: (code: string) => void
    disabled?: boolean
    view?: 'known' | 'rates'
  }

  let {
    entries,
    defaultSuccessRate = DEFAULT_SUCCESS_RATE,
    onapply,
    disabled = false,
    view = 'known',
  }: Props = $props()

  const others = $derived(otherSpinEntries(entries))

  function openMenu(code: string, e: MouseEvent, current?: number) {
    if (view === 'rates') return
    e.preventDefault()
    if (!isRosterCodeKnown(entries, code)) return
    openRosterSuccessMenu({
      clientX: e.clientX,
      clientY: e.clientY,
      category: 'spins',
      code,
      currentRate: current ?? defaultSuccessRate,
    })
  }

  function onCellClick(code: string) {
    if (disabled) return
    toggleRosterKnown('spins', code, defaultSuccessRate)
  }
</script>

<div class="spin-grid-wrap" class:disabled>
<table class="roster-matrix roster-matrix--wide-label">
  <thead>
    <tr>
      <th class="corner" aria-hidden="true"></th>
      {#each SPIN_LEVELS as level}
        <th class="col-head data">{level}</th>
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each SPIN_TYPES as type}
      <tr>
        <th class="row-head wide data">{type}</th>
        {#each SPIN_LEVELS as level}
          {@const code = spinCode(type, level)}
          {@const state = rosterCellState(entries, code)}
          {@const entry = entries.find((e) => e.code === code)}
          <td>
            <RosterMatrixCell
              {code}
              {state}
              successRate={entrySuccessRate(entry) ?? defaultSuccessRate}
              {view}
              compact
              onclick={() => onCellClick(code)}
              oncontextmenu={(e) => openMenu(code, e, entrySuccessRate(entry))}
              ondblclick={() => state === 'active' && onapply?.(code)}
              onRateChange={(rate) => setRosterSuccessRate('spins', code, rate)}
            />
          </td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>

{#if others.length > 0 && view === 'known'}
  <div class="variants">
    <div class="variant-label label-section">Variants (F/C)</div>
    <div class="variant-chips">
      {#each others as entry (entry.code)}
        <button
          type="button"
          class="variant data"
          class:known={isRosterCodeKnown(entries, entry.code)}
          onclick={() => !disabled && toggleRosterKnown('spins', entry.code, defaultSuccessRate)}
          oncontextmenu={(e) => openMenu(entry.code, e, entrySuccessRate(entry))}
          ondblclick={() => onapply?.(entry.code)}
        >
          {entry.code}
        </button>
      {/each}
    </div>
  </div>
{/if}
</div>

<style>
  .spin-grid-wrap.disabled {
    opacity: 0.5;
    pointer-events: none;
  }
  .spin-grid-wrap {
    width: 100%;
    min-width: 0;
  }
  .variants {
    margin-top: var(--space-2);
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .variant-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .variant {
    height: var(--control-height-chip);
    padding: 0 var(--space-2);
    font-size: var(--type-caption);
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    background: var(--surface-input);
    cursor: pointer;
    color: var(--ink);
    opacity: 0.45;
  }
  .variant.known {
    opacity: 1;
    background: var(--surface-success-medium);
    border-color: var(--border-success);
    color: var(--status-success-text);
  }
  .variant:hover {
    background: var(--hover-accent-subtle);
  }
</style>
