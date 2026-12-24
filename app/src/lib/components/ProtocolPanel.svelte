<script lang="ts">
  import { checkCompliance, isCompliant } from '../engine/compliance'
  import { customProfileRuleCount } from '../compliance/customProfiles'
  import { elementValue, elementDisplayName } from '../engine/score'
  import { scoreProgram } from '../engine/programScore'
  import { childChoreoMovesForSequence } from '../engine/choreoSequence'
  import { childTurnsForSequence, turnCodeFromEvent } from '../engine/stepSequence'
  import { eventDisplayLabel } from '../data/expressions'
  import { formatDecimal } from '../studio/formatNumber'
  import { programContextStatus, rulesetModeForDocument } from '../studio/rulesetResolver'
  import { openAthleteProgramTab } from '../studio/athletePaneShell'
  import { openSettings } from '../studio/settingsShell'
  import { turnDisplayName } from '../studio/turnDisplay'
  import {
    activeChapter,
    athleteProfile,
    applyElementCodeSwap,
    beginPlaceExistingEvent,
    programDesignSpeedMps,
    restorePlanItem,
    selectedId,
    updateTurnCode,
  } from '../store'
  import { eventIsPlaced } from '../studio/placement'
  import { filterEventsByChapter } from '../studio/chapters'
  import OptimizerAdvisor from './studio/OptimizerAdvisor.svelte'
  import CollapsibleSection from './studio/CollapsibleSection.svelte'
  import ScoreForecast from './studio/ScoreForecast.svelte'
  import IceCoverageSection from './studio/IceCoverageSection.svelte'
  import { computeIceCoverage, meetsStretchConstraints } from '../studio/iceCoverage'
  import { resolveProfile } from '../data/registry'
  import { personalizationAllowed } from '../governance/featureGate'
  import type { SlotProposal } from '../engine/optimizerPropose'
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
  const customProfile = $derived(doc.ruleset?.overlay ?? null)
  const rulesetMode = $derived(rulesetModeForDocument(doc))
  const rulesetCtx = $derived(programContextStatus(doc))
  const rulesetWarning = $derived.by(() => {
    if (rulesetModeForDocument(doc) !== 'auto') return null
    const { axes, resolvedId, matchCount, profileFound } = rulesetCtx
    if (matchCount === 0) {
      const segHint = axes.category === 'basic-novice' || axes.category === 'intermediate-novice'
        ? ' (FS only — switch to Free)'
        : ''
      return `No requirements profile for ${axes.discipline} · ${axes.segment} · ${axes.category} · ${axes.gender} (${axes.season})${segHint}. Set skater level on Athlete tab or switch to manual profile pick.`
    }
    if (!resolvedId) {
      return 'Ruleset not resolved — compliance checks may be incomplete. Set skater level on Athlete tab.'
    }
    if (!profileFound) {
      return `Profile ${resolvedId} is not registered in manifest — add data/profiles/ and manifest.json entry.`
    }
    return null
  })
  const linkedAthlete = $derived.by(() => {
    const id = doc.meta?.athleteId
    const profile = $athleteProfile
    if (!id || !profile || profile.athleteId !== id) return null
    return profile
  })
  const findings = $derived(checkCompliance(doc, undefined, linkedAthlete))
  const compliant = $derived(isCompliant(findings))
  const failCount = $derived(findings.filter((f) => f.status === 'FAIL').length)
  const baseFindings = $derived(findings.filter((f) => f.source !== 'overlay'))
  const overlayFindings = $derived(findings.filter((f) => f.source === 'overlay'))
  const hasOverlayRules = $derived(
    customProfile ? customProfileRuleCount(customProfile) > 0 : false,
  )

  const elementEvents = $derived(
    filterEventsByChapter(
      doc.events
        .filter((e) => e.kind === 'element' && e.element)
        .sort((a, b) => a.time.startSec - b.time.startSec),
      chapterFilter,
    ),
  )

  const planItems = $derived(doc.protocolPlan?.items ?? [])

  type ProtocolRow =
    | {
        kind: 'element'
        id: string
        num: number
        pass: number | null
        code: string
        element: string
        bv: number
        secondHalf: boolean
        repeated: boolean
        goe: number | undefined
        status: string
        placed: boolean
        turnCount: number
      }
    | {
        kind: 'turn'
        id: string
        parentId: string
        code: string
        label: string
        status: string
        placed: boolean
      }
    | {
        kind: 'choreo_move'
        id: string
        parentId: string
        code: string
        label: string
        status: string
        placed: boolean
      }

  // From the whole program, so a chapter filter doesn't change what a jump is worth.
  const scoreLines = $derived(new Map(scoreProgram(doc).elements.map((l) => [l.eventId, l])))

  const rows = $derived.by((): ProtocolRow[] => {
    let jp = 0
    const out: ProtocolRow[] = []
    elementEvents.forEach((e, i) => {
      const isJump = e.element!.type?.includes('jump')
      const pass = isJump ? ++jp : null
      const line = scoreLines.get(e.id)
      const goe = e.element!.plannedGOE
      const stepChildren =
        e.element?.type === 'step_sequence' ? childTurnsForSequence(doc.events, e.id) : []
      const choreoChildren =
        e.element?.type === 'choreo_sequence' ? childChoreoMovesForSequence(doc.events, e.id) : []
      let elementLabel = elementDisplayName(e.element!.code, doc)
      if (stepChildren.length > 0) {
        elementLabel = `${elementLabel} · ${stepChildren.length} turns`
      } else if (choreoChildren.length > 0) {
        elementLabel = `${elementLabel} · ${choreoChildren.length} moves`
      }
      out.push({
        kind: 'element',
        id: e.id,
        num: i + 1,
        pass,
        code: e.element!.code,
        element: elementLabel,
        bv: line?.baseValue ?? 0,
        secondHalf: line?.secondHalf ?? false,
        repeated: line?.repeated ?? false,
        goe,
        status: eventIsPlaced(e) ? 'placed' : 'unplaced',
        placed: eventIsPlaced(e),
        turnCount: stepChildren.length,
      })
      for (const child of stepChildren) {
        const code = turnCodeFromEvent(child)
        out.push({
          kind: 'turn',
          id: child.id,
          parentId: e.id,
          code,
          label: turnDisplayName(code),
          status: eventIsPlaced(child) ? 'placed' : 'unplaced',
          placed: eventIsPlaced(child),
        })
      }
      for (const child of choreoChildren) {
        const label = eventDisplayLabel(child)
        out.push({
          kind: 'choreo_move',
          id: child.id,
          parentId: e.id,
          code: child.expressionId ?? label,
          label,
          status: eventIsPlaced(child) ? 'placed' : 'unplaced',
          placed: eventIsPlaced(child),
        })
      }
    })
    return out
  })

  function formatGoeCell(goe: number | undefined): string {
    if (goe == null) return '—'
    return `${goe >= 0 ? '+' : ''}${formatDecimal(goe)}`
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

  let speedMps = $state(5.5)
  programDesignSpeedMps.subscribe((v) => {
    speedMps = v
  })

  const iceCoverage = $derived(
    doc.events?.length
      ? computeIceCoverage(doc.events, {
          speedMps,
          musicDurationSec: doc.music?.durationSec,
          requiredSpinCount: resolveProfile(doc)?.spins?.count ?? 0,
        })
      : null,
  )
  const iceStretchCheck = $derived(
    iceCoverage && personalizationAllowed('STRETCH_FLOORS', roster)
      ? meetsStretchConstraints(iceCoverage, {
          minStretchIndex: roster?.planning?.minStretchIndex,
          minZoneFraction: roster?.planning?.minZoneFraction,
        })
      : null,
  )
  const iceCoverageBadge = $derived(
    iceCoverage ? `Stretch ${iceCoverage.stretchIndex}` : undefined,
  )
  const iceCoverageBadgeTone = $derived<'ok' | 'warn' | 'neutral'>(
    iceStretchCheck && !iceStretchCheck.ok ? 'warn' : iceCoverage ? 'ok' : 'neutral',
  )

  function applyProposal(proposal: SlotProposal) {
    if (proposal.turnSwap) {
      updateTurnCode(proposal.turnSwap.turnEventId, proposal.turnSwap.toCode)
      return
    }
    if (!selectedElement?.element) return
    const bv = elementValue(proposal.code, doc)
    applyElementCodeSwap(selectedElement.id, proposal.code, bv ?? undefined)
  }

  function formatElementKind(e: ProgramEvent): string {
    if (e.element?.code) return elementDisplayName(e.element.code, doc)
    return e.label ?? e.kind
  }

  const selectedPlaced = $derived(selectedElement ? eventIsPlaced(selectedElement) : false)

  function placeSelectedOnIce() {
    if (!selectedElement) return
    beginPlaceExistingEvent(selectedElement.id)
  }

  const selectedTurnChildren = $derived(
    selectedElement?.element?.type === 'step_sequence'
      ? childTurnsForSequence(doc.events, selectedElement.id)
      : [],
  )

  const selectedChoreoChildren = $derived(
    selectedElement?.element?.type === 'choreo_sequence'
      ? childChoreoMovesForSequence(doc.events, selectedElement.id)
      : [],
  )

  const derivedStepSequence = $derived(selectedTurnChildren.length > 0)
  const derivedChoreoSequence = $derived(selectedChoreoChildren.length > 0)
  const derivedSequence = $derived(derivedStepSequence || derivedChoreoSequence)
</script>

<div class="protocol pane-fill">
  <div class="bar">
    {#if chapterFilter}
      <span class="chapter-view">Chapter · {chapterFilter.label}</span>
    {/if}
    <div class="ruleset-strip">
      <p class="ruleset-meta">
        <span class="label-field">Rules</span>
        <span class="ruleset-value data" title={profileId}>{profileId}</span>
        {#if rulesetMode === 'auto'}
          <span class="ruleset-mode">(auto)</span>
        {/if}
        {#if customProfile}
          <span class="ruleset-sep" aria-hidden="true">·</span>
          <span class="label-field">Custom</span>
          <span class="ruleset-custom" title={customProfile.id}>{customProfile.label}</span>
        {/if}
      </p>
    </div>
  </div>

  {#if rulesetWarning}
    <p class="ruleset-warn" role="status">{rulesetWarning}</p>
  {/if}

  <div class="protocol-upper">
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th class="num-col">#</th>
          <th class="num-col">Pass</th>
          <th>Code</th>
          <th>Element</th>
          <th class="num-col">BV</th>
          <th class="num-col">GOE</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row (`${row.kind}-${row.id}`)}
          {#if row.kind === 'element'}
          <tr
            class:sel={selected === row.id}
            class:jump-row={row.pass != null}
            class:stsq-row={row.turnCount > 0}
            onclick={() => selectRow(row.id)}
            onkeydown={(e) => e.key === 'Enter' && selectRow(row.id)}
            role="button"
            tabindex="0"
          >
            <td class="data num-col">{row.num}</td>
            <td class="data pass-cell num-col">{formatPassCell(row.pass)}</td>
            <td class="data code-cell">
              {row.code}{#if row.repeated}<span title="Same jump done solo twice — the second counts 80% of its base value">+REP</span>{/if}
            </td>
            <td>
              {row.element}
              {#if row.turnCount > 0}
                <span class="turn-count data">· {row.turnCount} turns</span>
              {/if}
            </td>
            <td class="data num-col">
              {formatDecimal(row.bv)}{#if row.secondHalf}<span title="Second half of the program — base value × 1.1">&nbsp;x</span>{/if}
            </td>
            <td class="data goe num-col" class:unset={row.goe == null}>{formatGoeCell(row.goe)}</td>
            <td class="status" class:unplaced={!row.placed}>{row.status}</td>
          </tr>
          {:else}
          <tr
            class="turn-row"
            class:sel={selected === row.id}
            onclick={() => selectRow(row.id)}
            onkeydown={(e) => e.key === 'Enter' && selectRow(row.id)}
            role="button"
            tabindex="0"
          >
            <td class="data nested">↳</td>
            <td class="data pass-cell">—</td>
            <td class="data code-cell nested">{row.code}</td>
            <td class="nested">{row.label}</td>
            <td class="data">—</td>
            <td class="data goe unset">—</td>
            <td class="status" class:unplaced={!row.placed}>{row.status}</td>
          </tr>
          {/if}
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
          {#if selectedElement && derivedSequence}
            · <span class="derived-hint">{derivedStepSequence ? 'derived from turns' : 'derived from moves'}</span>
          {/if}
        </div>
        {#if selectedElement && !selectedPlaced}
          <button type="button" class="place-btn" onclick={placeSelectedOnIce}>Place on ice…</button>
        {/if}
        {#if selectedElement}
        {#if selectedTurnChildren.length}
          <div class="turn-list">
            <div class="turn-list-head">
              <span>Turns ({selectedTurnChildren.length})</span>
              <span class="derived-hint inline">Level auto-updates on edit</span>
            </div>
            <ol class="turn-ol data">
              {#each selectedTurnChildren as turn, i (turn.id)}
                <li>
                  <button type="button" class="turn-pick" onclick={() => selectRow(turn.id)}>
                    {i + 1}. {turnCodeFromEvent(turn)}
                  </button>
                </li>
              {/each}
            </ol>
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
  </div>

  <div class="lower-sections">
    <CollapsibleSection title="Score forecast" expanded={true}>
      <ScoreForecast doc={doc} profile={roster} />
    </CollapsibleSection>

    <CollapsibleSection title="Optimizer advisor" expanded={false}>
      <OptimizerAdvisor
        embedded
        doc={doc}
        profile={roster}
        selectedEvent={selectedEvent}
        onApply={applyProposal}
      />
    </CollapsibleSection>

    <CollapsibleSection
      title="Ice coverage"
      expanded={false}
      badge={iceCoverageBadge}
      badgeTone={iceCoverageBadgeTone}
    >
      <IceCoverageSection doc={doc} profile={roster} coverage={iceCoverage} />
    </CollapsibleSection>

    <CollapsibleSection
      title="Compliance"
      expanded={false}
      badge={compliant ? 'Compliant' : `${failCount} issue${failCount === 1 ? '' : 's'}`}
      badgeTone={compliant ? 'ok' : 'warn'}
    >
      {#if findings.length}
        {#if baseFindings.length}
          <p class="finding-group-label">Base profile (ISU)</p>
          <ul class="compliance-list">
            {#each baseFindings as f, i (`base-${i}`)}
              <li class="finding {f.status.toLowerCase()}">{f.message}</li>
            {/each}
          </ul>
        {/if}
        {#if hasOverlayRules && overlayFindings.length}
          <p class="finding-group-label">Custom profile</p>
          <ul class="compliance-list">
            {#each overlayFindings as f, i (`overlay-${i}`)}
              <li class="finding {f.status.toLowerCase()}">{f.message}</li>
            {/each}
          </ul>
        {/if}
        <p class="compliance-footnote">
          <button type="button" class="footnote-link" onclick={openAthleteProgramTab}>Program settings</button>
          ·
          <button type="button" class="footnote-link" onclick={() => openSettings('compliance')}>
            Custom profiles
          </button>
        </p>
        <p class="compliance-disclaimer">
          Planning aid from bundled rulesets — not a guarantee of ISU legality. Verify before
          competition submission.
        </p>
      {:else}
        <p class="compliance-empty">No compliance checks for this program.</p>
      {/if}
    </CollapsibleSection>
  </div>
</div>

<style>
  .protocol {
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    overflow-x: hidden;
    min-width: 0;
    min-height: 0;
  }
  .protocol-upper {
    flex: 0 0 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .bar {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
    padding: 6px 12px;
    font-size: var(--type-caption);
    color: var(--edge);
    border-bottom: 1px solid var(--border-frost-row);
    flex: 0 0 auto;
    position: sticky;
    top: 0;
    z-index: 2;
    background: var(--ice);
  }
  .ruleset-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: flex-end;
    min-width: 0;
    flex: 1 1 auto;
    margin-left: auto;
  }
  .ruleset-meta {
    margin: 0;
    font-size: var(--type-caption);
    line-height: 1.4;
    color: var(--ink);
    text-align: right;
    overflow-wrap: anywhere;
  }
  .ruleset-meta :global(.label-field) {
    margin-right: 4px;
  }
  .ruleset-value {
    color: var(--ink);
    font-weight: 500;
  }
  .ruleset-mode {
    margin-left: 4px;
    color: var(--edge);
    font-weight: 400;
  }
  .ruleset-sep {
    margin: 0 5px;
    color: var(--edge);
    opacity: 0.55;
  }
  .ruleset-custom {
    margin-left: 4px;
    color: var(--accent-coral);
    font-weight: 500;
  }
  .chapter-view {
    flex: 0 1 auto;
    color: var(--accent-coral);
    font-weight: 500;
    letter-spacing: 0.6px;
    text-transform: none;
    font-size: var(--type-caption);
  }
  .ruleset-warn {
    margin: 0;
    padding: 8px 12px;
    font-size: var(--type-sm);
    line-height: 1.35;
    color: var(--warn);
    background: var(--surface-warn);
    border-bottom: 1px solid var(--border-warn-subtle);
    flex: 0 0 auto;
  }
  .table-wrap {
    flex: 0 0 auto;
    overflow: visible;
    min-height: 0;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: clamp(var(--type-caption), 2.2cqi, var(--type-md));
  }
  th {
    text-align: left;
    font-weight: 500;
    color: var(--edge);
    font-size: var(--type-caption);
    letter-spacing: 0;
    text-transform: none;
    padding: 5px 8px;
    vertical-align: bottom;
    white-space: nowrap;
    background: var(--surface-pane-faint);
    border-bottom: 1px solid var(--border-frost-medium);
  }
  th.num-col,
  td.num-col {
    text-align: center;
  }
  td {
    padding: 5px 8px;
    border-bottom: 1px solid var(--border-frost-divider);
  }
  tr {
    cursor: pointer;
  }
  tr.sel td {
    background: var(--hover-accent);
  }
  tr:hover td {
    background: var(--surface-accent-row);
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
    font-size: var(--type-micro);
    letter-spacing: 0.4px;
    color: var(--edge);
  }
  tr.jump-row td.pass-cell {
    color: var(--ink);
    font-weight: 500;
  }
  tr.turn-row td {
    font-size: var(--type-caption);
    color: var(--edge);
    background: var(--surface-neutral);
  }
  tr.turn-row.sel td {
    background: var(--hover-accent-row);
  }
  td.nested {
    padding-left: 14px;
  }
  .turn-count {
    font-size: var(--type-micro);
    color: var(--edge);
    font-weight: 400;
  }
  .turn-list {
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px solid var(--border-frost-subtle);
  }
  .turn-list-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: var(--type-micro);
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--edge);
    margin-bottom: 6px;
  }
  .derived-hint {
    font-size: var(--type-micro);
    color: var(--edge);
    text-transform: none;
    letter-spacing: 0;
    font-weight: 400;
  }
  .derived-hint.inline {
    text-transform: none;
    letter-spacing: 0;
  }
  .refresh-btn {
    border: 1px solid var(--border-frost);
    background: var(--surface-input);
    border-radius: var(--control-radius);
    padding: 2px 6px;
    font-size: var(--type-micro);
    color: var(--ink);
    cursor: pointer;
    text-transform: none;
    letter-spacing: 0;
  }
  .refresh-btn:hover {
    background: var(--hover-accent);
  }
  .turn-ol {
    margin: 0;
    padding-left: 18px;
    font-size: var(--type-sm);
  }
  .turn-pick {
    border: none;
    background: none;
    padding: 0;
    color: var(--ink);
    cursor: pointer;
    font: inherit;
  }
  .turn-pick:hover {
    color: var(--accent-slate);
    text-decoration: underline;
  }
  .status {
    font-size: var(--type-micro);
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
    background: var(--surface-neutral-medium);
  }
  .restore-btn {
    border: 1px solid var(--border-frost);
    background: var(--surface-input-muted);
    border-radius: var(--control-radius);
    padding: 2px 6px;
    font-size: var(--type-micro);
    font-weight: 500;
    color: var(--ink);
    cursor: pointer;
    text-transform: none;
    letter-spacing: 0;
  }
  .restore-btn:hover {
    background: var(--hover-accent);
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
    border: 1px solid var(--border-accent);
    border-radius: var(--control-radius);
    background: var(--surface-accent-soft);
    font-size: var(--type-sm);
    font-weight: 500;
    color: var(--ink);
    cursor: pointer;
  }
  .place-btn:hover {
    background: var(--surface-accent-chip);
  }
  .detail {
    flex: 0 0 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
    border-top: 1px solid var(--border-frost-medium);
    overflow: visible;
  }
  .lower-sections {
    flex: 0 0 auto;
    min-width: 0;
    overflow: visible;
    background: var(--surface-glass-faint);
  }
  .compliance-list {
    list-style: none;
    margin: 0;
    padding: 0;
    font-size: var(--type-sm);
    color: var(--edge);
  }
  .compliance-list .finding {
    padding: 4px 0;
    line-height: 1.35;
    border-bottom: 0.5px solid var(--border-frost-light);
  }
  .compliance-list .finding:last-child {
    border-bottom: none;
  }
  .compliance-list .finding.pass::before {
    content: '✓ ';
    color: var(--status-success-text);
  }
  .compliance-list .finding.fail::before {
    content: '✗ ';
    color: var(--fail);
  }
  .compliance-empty {
    margin: 0;
    font-size: var(--type-sm);
    color: var(--edge);
  }
  .finding-group-label {
    margin: 8px 0 4px;
    font-size: var(--type-micro);
    font-weight: 600;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .finding-group-label:first-child {
    margin-top: 0;
  }
  .compliance-footnote {
    margin: 8px 0 0;
    font-size: var(--type-caption);
    color: var(--edge);
  }
  .compliance-disclaimer {
    margin: 8px 0 0;
    font-size: var(--type-micro);
    color: var(--edge);
    line-height: 1.35;
    opacity: 0.9;
  }
  .footnote-link {
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    font-size: inherit;
    color: var(--accent-coral);
    text-decoration: underline;
    cursor: pointer;
  }
  .detail-body {
    padding: 8px 12px 12px;
    flex: 1;
  }
  .hero {
    font-size: clamp(calc(18px * var(--ui-scale)), 6cqi, calc(28px * var(--ui-scale)));
    font-weight: 500;
    line-height: 1.1;
  }
  .sub {
    font-size: var(--type-sm);
    color: var(--edge);
    margin: 4px 0 10px;
  }
  .meta {
    margin-top: 10px;
    font-size: var(--type-sm);
    color: var(--edge);
  }
  .empty {
    padding: 12px;
    font-size: var(--type-md);
    color: var(--edge);
  }
</style>
