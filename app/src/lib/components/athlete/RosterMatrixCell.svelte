<script lang="ts">
  import type { JumpCellState } from '../../studio/jumpRoster'
  import type { RosterCellState } from '../../studio/rosterGrid'
  import { formatSuccessRate } from '../../studio/rosterSuccess'

  interface Props {
    code: string
    state: RosterCellState | JumpCellState
    successRate?: number
    compact?: boolean
    onclick?: (e: MouseEvent) => void
    oncontextmenu?: (e: MouseEvent) => void
    ondblclick?: (e: MouseEvent) => void
  }

  let { code, state, successRate, compact = false, onclick, oncontextmenu, ondblclick }: Props =
    $props()

  const known = $derived(state === 'active' || state === 'implied')

  const title = $derived(
    state === 'implied'
      ? `${code} — known from harder ${code.replace(/^\d+/, '')} · right-click for success rate`
      : known && successRate != null
        ? `Success rate ${formatSuccessRate(successRate)} · right-click to edit`
        : known
          ? `${code} — right-click to set success rate`
          : `${code} — click to add`,
  )
</script>

<button
  type="button"
  class="cell data"
  class:compact
  class:active={state === 'active'}
  class:implied={state === 'implied'}
  {title}
  {onclick}
  {oncontextmenu}
  {ondblclick}
>
  <span class="code">{code}</span>
  {#if state === 'active' && successRate != null}
    <span class="rate">{formatSuccessRate(successRate)}</span>
  {:else if state === 'implied'}
    <span class="rate implied-mark">·</span>
  {/if}
</button>

<style>
  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    min-width: 0;
    padding: 4px 2px;
    border: 1px solid rgba(185, 215, 234, 0.45);
    border-radius: 3px;
    background: rgba(255, 255, 255, 0.25);
    color: var(--edge);
    font-size: 9px;
    cursor: pointer;
    line-height: 1.1;
  }
  .cell.compact {
    font-size: 8px;
    padding: 3px 1px;
  }
  .cell:hover {
    background: rgba(var(--teal-rgb), 0.1);
    border-color: rgba(var(--teal-rgb), 0.55);
  }
  .cell.active {
    background: rgba(var(--teal-rgb), 0.16);
    border-color: rgba(var(--forest-rgb), 0.65);
    color: var(--accent-forest);
  }
  .cell.implied {
    background: rgba(var(--teal-rgb), 0.09);
    border-color: rgba(var(--teal-rgb), 0.55);
    color: var(--accent-forest);
    border-style: dashed;
  }
  .code {
    font-weight: 500;
  }
  .rate {
    font-size: 7px;
    opacity: 0.9;
    color: var(--accent-teal);
  }
  .cell.active .rate {
    color: var(--accent-forest);
  }
  .implied-mark {
    letter-spacing: 0;
    font-weight: 700;
    color: var(--accent-teal);
  }
</style>
