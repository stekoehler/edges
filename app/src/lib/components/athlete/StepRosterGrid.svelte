<script lang="ts">
  import { toggleRosterKnown } from '../../store'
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
  }

  let { entries, defaultSuccessRate = DEFAULT_SUCCESS_RATE, onapply }: Props = $props()

  function onCellClick(code: string) {
    toggleRosterKnown('steps', code, defaultSuccessRate)
  }

  function onCellContextMenu(code: string, e: MouseEvent) {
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

<table class="matrix">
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
        <th class="row-head data">{seqType.label}</th>
        {#each STEP_LEVELS as level}
          {@const code = stepCode(seqType.id, level)}
          {@const state = rosterCellState(entries, code)}
          {@const entry = entries.find((e) => e.code === code)}
          <td>
            <RosterMatrixCell
              {code}
              {state}
              successRate={entrySuccessRate(entry)}
              compact
              onclick={() => onCellClick(code)}
              oncontextmenu={(e) => onCellContextMenu(code, e)}
              ondblclick={() => state === 'active' && onapply?.(code)}
            />
          </td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>

<style>
  .matrix {
    width: 100%;
    border-collapse: separate;
    border-spacing: 3px;
    table-layout: fixed;
  }
  .corner,
  .row-head,
  .col-head {
    font-size: 8px;
    font-weight: 500;
    color: var(--edge);
    text-align: center;
    padding: 0;
  }
  .row-head {
    width: 34px;
    text-align: left;
    padding-right: 4px;
  }
  td {
    padding: 0;
    vertical-align: middle;
  }
</style>
