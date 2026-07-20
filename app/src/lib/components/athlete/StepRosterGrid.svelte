<script lang="ts">
  import { setRosterSuccessRate, toggleRosterKnown } from '../../store'
  import type { RosterEntry } from '../../types-athlete'
  import { isRosterCodeKnown } from '../../studio/jumpRoster'
  import { DEFAULT_SUCCESS_RATE, entrySuccessRate } from '../../studio/rosterSuccess'
  import { openRosterSuccessMenu } from '../../studio/rosterSuccessMenu'
  import { STEP_LEVELS, STEP_SEQ_TYPES, rosterCellState, stepCode } from '../../studio/rosterGrid'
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

  function onCellClick(code: string) {
    if (disabled) return
    toggleRosterKnown('steps', code, defaultSuccessRate)
  }

  function onCellContextMenu(code: string, e: MouseEvent) {
    if (view === 'rates') return
    e.preventDefault()
    if (!isRosterCodeKnown(entries, code)) return
    const entry = entries.find((x) => x.code === code)
    openRosterSuccessMenu({
      clientX: e.clientX,
      clientY: e.clientY,
      category: 'steps',
      code,
      currentRate: entrySuccessRate(entry) ?? defaultSuccessRate,
    })
  }
</script>

<div class="step-grid-wrap" class:disabled>
<table class="roster-matrix roster-matrix--wide-label">
  <thead>
    <tr>
      <th class="corner" aria-hidden="true"></th>
      {#each STEP_LEVELS as level}
        <th class="col-head data">{level}</th>
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each STEP_SEQ_TYPES as seqType}
      <tr>
        <th class="row-head wide data">{seqType.label}</th>
        {#each STEP_LEVELS as level}
          {@const code = stepCode(seqType.id, level)}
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
              oncontextmenu={(e) => onCellContextMenu(code, e)}
              ondblclick={() => state === 'active' && onapply?.(code)}
              onRateChange={(rate) => setRosterSuccessRate('steps', code, rate)}
            />
          </td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>
</div>

<style>
  .step-grid-wrap.disabled {
    opacity: 0.5;
    pointer-events: none;
  }
  .step-grid-wrap {
    width: 100%;
    min-width: 0;
  }
</style>
