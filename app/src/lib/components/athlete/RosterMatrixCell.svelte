<script lang="ts">
  import type { JumpCellState } from '../../studio/jumpRoster'
  import type { RosterCellState } from '../../studio/rosterGrid'
  import { clampSuccessRatePercent, formatSuccessRate } from '../../studio/rosterSuccess'

  interface Props {
    code: string
    state: RosterCellState | JumpCellState
    successRate?: number
    view?: 'known' | 'rates'
    compact?: boolean
    onclick?: (e: MouseEvent) => void
    oncontextmenu?: (e: MouseEvent) => void
    ondblclick?: (e: MouseEvent) => void
    onRateChange?: (pct: number) => void
  }

  let {
    code,
    state,
    successRate,
    view = 'known',
    compact = false,
    onclick,
    oncontextmenu,
    ondblclick,
    onRateChange,
  }: Props = $props()

  const known = $derived(state === 'active' || state === 'implied')

  const title = $derived(
    view === 'rates'
      ? state === 'active'
        ? `${code} — success rate`
        : state === 'implied'
          ? `${code} — implied from harder skill`
          : `${code} — not in repertoire`
      : state === 'implied'
        ? `${code} — known from harder ${code.replace(/^\d+/, '')} · right-click for success rate`
        : known && successRate != null
          ? `Success rate ${formatSuccessRate(successRate)} · right-click to edit`
          : known
            ? `${code} — right-click to set success rate`
            : `${code} — click to add`,
  )

  function onRateInput(e: Event) {
    if (!onRateChange) return
    const raw = (e.target as HTMLInputElement).value.trim().replace('%', '')
    const pct = Number.parseFloat(raw)
    if (!Number.isFinite(pct)) return
    onRateChange(clampSuccessRatePercent(pct))
  }
</script>

{#if view === 'rates'}
  <div class="rate-cell data" class:compact class:active={state === 'active'} class:implied={state === 'implied'} {title}>
    {#if state === 'active'}
      <input
        class="rate-input data"
        type="text"
        inputmode="decimal"
        value={formatSuccessRate(successRate).replace('%', '')}
        oninput={onRateInput}
        onclick={(e) => e.stopPropagation()}
        aria-label={`Success rate for ${code}`}
      />
      <span class="rate-suffix">%</span>
    {:else if state === 'implied'}
      <span class="rate-placeholder implied-mark">·</span>
    {:else}
      <span class="rate-placeholder">—</span>
    {/if}
  </div>
{:else}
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
  </button>
{/if}

<style>
  .cell,
  .rate-cell {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    box-sizing: border-box;
    min-width: 0;
    min-height: var(--control-height-chip);
    padding: 0 var(--space-1);
    border: 1px solid var(--border-frost-medium);
    border-radius: var(--control-radius);
    background: var(--surface-input-light);
    color: var(--edge);
    font-size: var(--type-caption);
    line-height: 1.1;
  }
  .cell {
    cursor: pointer;
  }
  .cell.compact,
  .rate-cell.compact {
    font-size: var(--type-micro);
  }
  .cell:hover {
    background: var(--surface-success);
    border-color: var(--border-success-subtle);
  }
  .cell.active,
  .rate-cell.active {
    background: var(--surface-success-medium);
    border-color: var(--border-success);
    color: var(--status-success-text);
  }
  .cell.implied,
  .rate-cell.implied {
    background: var(--surface-success);
    border-color: var(--border-success-subtle);
    color: var(--status-success-text);
    border-style: dashed;
  }
  .code {
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
  }
  .rate-input {
    width: 2.2em;
    padding: 0;
    border: none;
    background: transparent;
    text-align: center;
    font-size: inherit;
    font-weight: 500;
    color: inherit;
    flex: 0 0 auto;
  }
  .rate-input:focus {
    outline: none;
  }
  .rate-input:focus-visible {
    outline: none;
  }
  .rate-cell:focus-within:has(:focus-visible) {
    border-color: var(--active-accent-border);
    box-shadow: var(--focus-ring-strong);
  }
  .rate-suffix {
    font-size: var(--type-2xs);
    opacity: 0.85;
    flex: 0 0 auto;
  }
  .rate-placeholder {
    font-size: var(--type-micro);
    opacity: 0.55;
  }
  .implied-mark {
    font-weight: 700;
    color: var(--accent-teal);
    opacity: 1;
  }
</style>
