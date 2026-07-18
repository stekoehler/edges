<script lang="ts">
  import { checkCompliance, isCompliant } from '../engine/compliance'
  import { elementValue } from '../engine/score'
  import {
    activeChapter,
    athleteProfile,
    beginPlaceExistingEvent,
    restorePlanItem,
    selectedId,
    updateElement,
    updateEvent,
  } from '../store'
  import { eventIsPlaced } from '../studio/placement'
  import { filterEventsByChapter } from '../studio/chapters'
  import { candidatesForSlot } from '../studio/rosterCandidates'
  import OptimizerAdvisor from './studio/OptimizerAdvisor.svelte'
  import type { ProgramDocument, ProgramEvent } from '../types'

  interface Props {
    doc: ProgramDocument
    selected?: string | null
    onSelect?: (id: string) => void
  }

  let { doc, selected = null, onSelect }: Props = $props()

  let chapterFilter = $state<import('../types').ProgramChapter | null>(null)
  activeChapter.subscribe((v) => {
    chapterFilter = v
  })

  const profileId = $derived(doc.ruleset?.id ?? '—')
  const findings = $derived(checkCompliance(doc))
  const compliant = $derived(isCompliant(findings))

  const elementEvents = $derived(
    filterEventsByChapter(
      doc.events
        .filter((e) => e.kind === 'element' && e.element)
        .sort((a, b) => a.time.startSec - b.time.startSec),
      chapterFilter,
    ),
  )

  const planItems = $derived(doc.protocolPlan?.items ?? [])

  const rows = $derived.by(() => {
    let jp = 0
    return elementEvents.map((e, i) => {
      const isJump = e.element!.type?.includes('jump')
      const pass = isJump ? ++jp : null
      const bv = e.element!.plannedBaseValue ?? elementValue(e.element!.code, doc) ?? 0
      const goe = e.element!.plannedGOE
      const kind = formatElementKind(e)
      const elementLabel =
        pass != null ? `${kind} · pass ${pass}` : kind
      return {
        id: e.id,
        num: i + 1,
        pass,
        code: e.element!.code,
        element: elementLabel,
        bv,
        goe,
        status: eventIsPlaced(e) ? 'placed' : 'unplaced',
        placed: eventIsPlaced(e),
      }
    })
  })

  function formatGoeCell(goe: number | undefined): string {
    if (goe == null) return '—'
    return `${goe >= 0 ? '+' : ''}${goe.toFixed(2)}`
  }

  function formatPassCell(pass: number | null): string {
    if (pass == null) return '—'
    return `P${pass}`
  }

  const selectedEvent = $derived(
    (selected ? doc.events.find((e) => e.id === selected) : null) ?? null,
  ) as ProgramEvent | null

  const selectedElement = $derived(
    selectedEvent?.kind === 'element' && selectedEvent.element ? selectedEvent : null,
  )

  function selectRow(id: string) {
    selectedId.set(id)
    onSelect?.(id)
  }

  let roster = $state<import('../types-athlete').AthleteProfile | null>(null)
  athleteProfile.subscribe((v) => {
    roster = v
  })

  const rosterPicks = $derived.by(() => {
    if (!roster || !selectedElement?.element) return []
    return candidatesForSlot(roster, selectedElement)
  })

  function pickRosterCode(code: string) {
    if (!selectedElement?.element) return
    updateElement(selectedElement.id, { code })
  }

  function formatElementKind(e: ProgramEvent): string {
    const t = e.element?.type ?? ''
    if (t.includes('jump')) return 'Jump'
    if (t === 'spin') return 'Spin'
    if (t.includes('step')) return 'Step seq'
    if (t.includes('choreo')) return 'Choreo'
    return e.element?.type ?? e.kind
  }

  function onCodeInput(e: Event) {
    if (!selectedEvent?.element) return
    updateElement(selectedEvent.id, { code: (e.target as HTMLInputElement).value })
  }

  function onGoeInput(e: Event) {
    if (!selectedEvent?.element) return
    const raw = (e.target as HTMLInputElement).value.trim()
    if (raw === '') {
      updateElement(selectedEvent.id, { plannedGOE: undefined })
      return
    }
    const v = parseFloat(raw)
    updateElement(selectedEvent.id, { plannedGOE: Number.isFinite(v) ? v : undefined })
  }

  function onBvInput(e: Event) {
    if (!selectedEvent?.element) return
    const v = parseFloat((e.target as HTMLInputElement).value)
    updateElement(selectedEvent.id, { plannedBaseValue: Number.isFinite(v) ? v : 0 })
  }

  function onLabelInput(e: Event) {
    if (!selectedEvent) return
    updateEvent(selectedEvent.id, { label: (e.target as HTMLInputElement).value })
  }

  function onStartInput(e: Event) {
    if (!selectedEvent) return
    const v = parseFloat((e.target as HTMLInputElement).value)
    if (!Number.isFinite(v)) return
    updateEvent(selectedEvent.id, { time: { ...selectedEvent.time, startSec: v } })
  }

  function placeSelectedOnIce() {
    if (!selectedElement) return
    beginPlaceExistingEvent(selectedElement.id)
  }

  const selectedPlaced = $derived(selectedElement ? eventIsPlaced(selectedElement) : false)
</script>

<div class="protocol pane-fill">
  <div class="bar">
    <span class="profile data">{profileId}</span>
    {#if chapterFilter}
      <span class="chapter-view">Chapter · {chapterFilter.label}</span>
    {/if}
    <span class="{compliant ? 'ok' : 'bad'}">{compliant ? 'COMPLIANT' : 'ISSUES'}</span>
  </div>

  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Pass</th>
          <th>Code</th>
          <th>Element</th>
          <th>BV</th>
          <th>GOE</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row (row.id)}
          <tr
            class:sel={selected === row.id}
            class:jump-row={row.pass != null}
            onclick={() => selectRow(row.id)}
            onkeydown={(e) => e.key === 'Enter' && selectRow(row.id)}
            role="button"
            tabindex="0"
          >
            <td class="data">{row.num}</td>
            <td class="data pass-cell">{formatPassCell(row.pass)}</td>
            <td class="data code-cell">{row.code}</td>
            <td>{row.element}</td>
            <td class="data">{row.bv.toFixed(2)}</td>
            <td class="data goe" class:unset={row.goe == null}>{formatGoeCell(row.goe)}</td>
            <td class="status" class:unplaced={!row.placed}>{row.status}</td>
          </tr>
        {/each}
        {#each planItems as item (item.id)}
          <tr class="plan-row">
            <td class="data">—</td>
            <td class="data pass-cell">—</td>
            <td class="data code-cell">{item.code}</td>
            <td>Off program</td>
            <td class="data">—</td>
            <td class="data goe unset">—</td>
            <td class="status plan">
              <button type="button" class="restore-btn" onclick={() => restorePlanItem(item.id)}>
                Add back
              </button>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="detail">
    <div class="detail-head">Selected element</div>
    {#if selectedEvent}
      <div class="detail-body">
        <div class="hero data">{selectedEvent.element?.code ?? selectedEvent.label ?? selectedEvent.kind}</div>
        <div class="sub">
          {#if selectedElement}
            {formatElementKind(selectedElement)} · {selectedElement.kind}
          {:else}
            {selectedEvent.kind}
          {/if}
          {#if selectedElement && !selectedPlaced}
            · <span class="unplaced-tag">not on ice</span>
          {/if}
        </div>
        {#if selectedElement && !selectedPlaced}
          <button type="button" class="place-btn" onclick={placeSelectedOnIce}>Place on ice…</button>
        {/if}
        {#if selectedElement}
        <div class="fields">
          <label>
            <span>Code</span>
            <input class="data" value={selectedEvent.element?.code ?? ''} oninput={onCodeInput} />
          </label>
          <label>
            <span>BV</span>
            <input
              class="data"
              type="number"
              step="0.1"
              value={selectedEvent.element?.plannedBaseValue ?? ''}
              oninput={onBvInput}
            />
          </label>
          <label>
            <span>GOE</span>
            <input
              class="data"
              type="number"
              step="0.25"
              placeholder="—"
              value={selectedEvent.element?.plannedGOE ?? ''}
              oninput={onGoeInput}
            />
          </label>
          <label>
            <span>Start (s)</span>
            <input
              class="data"
              type="number"
              step="0.1"
              value={selectedEvent.time.startSec}
              oninput={onStartInput}
            />
          </label>
          <label class="wide">
            <span>Label</span>
            <input value={selectedEvent.label ?? ''} oninput={onLabelInput} />
          </label>
        </div>
        {#if rosterPicks.length}
          <div class="roster-picks">
            <span class="pick-label">From roster</span>
            <div class="pick-chips">
              {#each rosterPicks as code}
                <button type="button" class="pick data" onclick={() => pickRosterCode(code)}>{code}</button>
              {/each}
            </div>
          </div>
        {/if}
        {/if}
        {#if selectedEvent.entry}
          <div class="meta data">
            Entry {selectedEvent.entry.foot}/{selectedEvent.entry.edge} ·
            ({selectedEvent.entry.pos.x.toFixed(1)}, {selectedEvent.entry.pos.y.toFixed(1)})
          </div>
        {/if}
      </div>
    {:else}
      <div class="empty">Click a protocol row to inspect and get optimizer suggestions.</div>
    {/if}
  </div>

  <div class="advisor-section">
    <OptimizerAdvisor
      doc={doc}
      profile={roster}
      selectedEvent={selectedElement}
      onApply={pickRosterCode}
    />
  </div>

  {#if findings.length}
    <div class="findings">
      {#each findings as f, i (i)}
        <div class="finding {f.status.toLowerCase()}">{f.message}</div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .protocol {
    overflow: hidden;
  }
  .bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    font-size: 9px;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--edge);
    border-bottom: 1px solid rgba(185, 215, 234, 0.4);
    flex: 0 0 auto;
  }
  .profile {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 50%;
  }
  .chapter-view {
    color: var(--accent-coral);
    font-weight: 500;
    letter-spacing: 0.6px;
    text-transform: none;
    font-size: 9px;
  }
  .ok {
    color: var(--success);
    font-weight: 500;
  }
  .bad {
    color: var(--fail);
    font-weight: 500;
  }
  .table-wrap {
    flex: 0 1 auto;
    max-height: 38%;
    min-height: 72px;
    overflow: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: clamp(9px, 2.2cqi, 11px);
  }
  th {
    position: sticky;
    top: 0;
    background: rgba(247, 251, 252, 0.85);
    backdrop-filter: blur(8px);
    text-align: left;
    font-weight: 500;
    color: var(--edge);
    font-size: 8px;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    padding: 6px 8px;
    border-bottom: 1px solid rgba(185, 215, 234, 0.45);
  }
  td {
    padding: 5px 8px;
    border-bottom: 1px solid rgba(185, 215, 234, 0.3);
  }
  tr {
    cursor: pointer;
  }
  tr.sel td {
    background: rgba(118, 159, 205, 0.18);
  }
  tr:hover td {
    background: rgba(118, 159, 205, 0.08);
  }
  .code-cell {
    font-weight: 500;
  }
  .goe {
    color: var(--accent-slate);
  }
  .goe.unset {
    color: var(--edge);
  }
  .pass-cell {
    font-size: 8px;
    letter-spacing: 0.4px;
    color: var(--edge);
  }
  tr.jump-row td.pass-cell {
    color: var(--ink);
    font-weight: 500;
  }
  .status {
    font-size: 8px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--edge);
  }
  .status.unplaced {
    color: var(--accent-coral);
    font-weight: 500;
  }
  tr.plan-row {
    opacity: 0.82;
    background: rgba(90, 107, 138, 0.06);
  }
  .restore-btn {
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.5);
    border-radius: 4px;
    padding: 2px 6px;
    font-size: 8px;
    font-weight: 500;
    color: var(--ink);
    cursor: pointer;
    text-transform: none;
    letter-spacing: 0;
  }
  .restore-btn:hover {
    background: rgba(118, 159, 205, 0.18);
  }
  .unplaced-tag {
    color: var(--accent-coral);
    font-weight: 500;
  }
  .place-btn {
    display: block;
    width: 100%;
    margin-bottom: 10px;
    padding: 7px 10px;
    border: 1px solid rgba(118, 159, 205, 0.65);
    border-radius: 6px;
    background: rgba(118, 159, 205, 0.2);
    font-size: 10px;
    font-weight: 500;
    color: var(--ink);
    cursor: pointer;
  }
  .place-btn:hover {
    background: rgba(118, 159, 205, 0.32);
  }
  .detail {
    flex: 0 1 auto;
    max-height: 32%;
    min-height: 72px;
    display: flex;
    flex-direction: column;
    border-top: 1px solid rgba(185, 215, 234, 0.45);
    overflow: auto;
  }
  .advisor-section {
    flex: 1 1 28%;
    min-height: 110px;
    overflow: auto;
    padding: 0 12px 8px;
    border-top: 1px solid rgba(185, 215, 234, 0.45);
    background: rgba(255, 255, 255, 0.12);
  }
  .detail-head {
    padding: 6px 12px;
    font-size: 8px;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--edge);
    flex: 0 0 auto;
  }
  .detail-body {
    padding: 0 12px 12px;
    flex: 1;
  }
  .hero {
    font-size: clamp(18px, 6cqi, 28px);
    font-weight: 500;
    line-height: 1.1;
  }
  .sub {
    font-size: 10px;
    color: var(--edge);
    margin: 4px 0 10px;
  }
  .fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .fields label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
  }
  .fields label.wide {
    grid-column: 1 / -1;
  }
  .fields input {
    padding: 5px 7px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 3px;
    font-size: 11px;
  }
  .meta {
    margin-top: 10px;
    font-size: 10px;
    color: var(--edge);
  }
  .roster-picks {
    margin-top: 10px;
  }
  .pick-label {
    display: block;
    font-size: 8px;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--edge);
    margin-bottom: 6px;
  }
  .pick-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .pick {
    padding: 3px 7px;
    font-size: 9px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    border-radius: 3px;
    background: rgba(255, 255, 255, 0.35);
    color: var(--ink);
    cursor: pointer;
  }
  .pick:hover {
    background: rgba(118, 159, 205, 0.2);
  }
  .empty {
    padding: 12px;
    font-size: 11px;
    color: var(--edge);
  }
  .findings {
    flex: 0 0 auto;
    max-height: 18%;
    overflow: auto;
    padding: 8px 12px 10px;
    font-size: 9px;
    color: var(--edge);
    border-top: 1px solid rgba(185, 215, 234, 0.35);
  }
  .finding.pass::before {
    content: '✓ ';
    color: var(--success);
  }
  .finding.fail::before {
    content: '✗ ';
    color: var(--fail);
  }
</style>
