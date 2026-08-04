<script lang="ts">
  import { onMount } from 'svelte'
  import { documentStorage } from '../../document/storage/browser'
  import { groupBySkater } from '../../document/library/recentsIndex'
  import type { LibraryProgramRef } from '../../document/library/types'
  import {
    complianceBadgeLabel,
    libraryDurabilityForRow,
    rulesetChipLabel,
    type LibraryDurabilityView,
  } from '../../document/library/libraryDurability'
  import { formatSeasonShort } from '../../studio/rulesetResolver'
  import { formatDecimal } from '../../studio/formatNumber'
  import { dismissVaultPrompt, wasVaultPromptDismissed } from '../../document/library/libraryPrefs'
  import type { LibraryContinueSession } from '../../document/library/types'
  import { formatVersionWhen } from '../../studio/documentAutosave'
  import { athleteProfile } from '../../store'
  import { resolveComplianceCategory } from '../../studio/ageGroupResolver'
  import { openSettings } from '../../studio/settingsShell'
  import LibraryAthleteRail from './LibraryAthleteRail.svelte'
  import MenuButton from './MenuButton.svelte'

  interface Props {
    onOpenProgram: (row: LibraryProgramRef) => void
    onNewProgram: () => void
    onOpenEdges: () => void
    onContinue: (documentId: string) => void
    onRelocate: (row: LibraryProgramRef) => void
    onRemoveFromLibrary: (documentId: string) => void
    vaultName?: string | null
    scanSkipped?: number
    scanning?: boolean
    loading?: boolean
  }

  let {
    onOpenProgram,
    onNewProgram,
    onOpenEdges,
    onContinue,
    onRelocate,
    onRemoveFromLibrary,
    vaultName = $bindable(null),
    scanSkipped = $bindable(0),
    scanning = $bindable(false),
    loading = $bindable(true),
  }: Props = $props()

  let programs = $state<LibraryProgramRef[]>([])
  let recoveryIds = $state<Set<string>>(new Set())
  let dirtyRecoveryIds = $state<Set<string>>(new Set())
  let continueSession = $state<LibraryContinueSession | null>(null)
  let selectedId = $state<string | null>(null)
  let durabilityById = $state<Record<string, LibraryDurabilityView>>({})
  let vaultPromptOpen = $state(false)
  /** `undefined` = all skaters; string = skater key (empty = unassigned). */
  let skaterFilter = $state<string | undefined>(undefined)

  const selected = $derived(programs.find((p) => p.documentId === selectedId) ?? null)
  const demoPrograms = $derived(programs.filter((p) => p.isDemoSample))
  const coachPrograms = $derived(programs.filter((p) => !p.isDemoSample))
  const groups = $derived(groupBySkater(coachPrograms))
  const sortedGroupKeys = $derived(
    [...groups.keys()].sort((a, b) => {
      if (!a) return 1
      if (!b) return -1
      return a.localeCompare(b)
    }),
  )
  const filteredGroupKeys = $derived(
    skaterFilter === undefined ? sortedGroupKeys : sortedGroupKeys.filter((k) => k === skaterFilter),
  )
  const filteredRows = $derived(
    skaterFilter === undefined ? [] : (groups.get(skaterFilter) ?? []),
  )

  const hasCoachPrograms = $derived(coachPrograms.length > 0)

  const deskCategory = $derived(resolveComplianceCategory($athleteProfile))

  const manifestSkaterNote = $derived.by(() => {
    if (!selected) return null
    const fileSkater = selected.skater?.trim()
    const deskLabel = $athleteProfile?.label?.trim()
    if (!fileSkater) return null
    if (!deskLabel) return `This file lists ${fileSkater}.`
    if (fileSkater !== deskLabel) {
      return `This file lists ${fileSkater}. PCS preview uses ${deskLabel}.`
    }
    return null
  })

  export async function refreshLibrary(options?: { requestVaultPermission?: boolean }) {
    loading = true
    try {
      const result = await documentStorage.listLibraryPrograms(options)
      programs = result.programs
      vaultName = result.vaultDisplayName
      scanSkipped = result.scanSkipped
      recoveryIds = result.recoveryIds
      dirtyRecoveryIds = result.dirtyRecoveryIds
      continueSession = result.continueSession
      const dur: Record<string, LibraryDurabilityView> = {}
      for (const row of programs) {
        dur[row.documentId] = await libraryDurabilityForRow(row, recoveryIds)
      }
      durabilityById = dur
      if (selectedId && !programs.some((p) => p.documentId === selectedId)) {
        selectedId = programs[0]?.documentId ?? null
      } else if (!selectedId && programs.length) {
        selectedId = continueSession?.documentId ?? programs[0].documentId
      }
    } finally {
      loading = false
    }
  }

  export async function chooseVault() {
    const handle = await documentStorage.pickVaultDirectory()
    if (!handle) return
    scanning = true
    try {
      await documentStorage.bindVaultDirectory(handle)
      vaultPromptOpen = false
      dismissVaultPrompt()
      await refreshLibrary()
    } finally {
      scanning = false
    }
  }

  export async function rescanVault() {
    scanning = true
    try {
      await refreshLibrary({ requestVaultPermission: true })
    } finally {
      scanning = false
    }
  }

  onMount(() => {
    void (async () => {
      await refreshLibrary()
      if (documentStorage.fsaaAvailable() && !wasVaultPromptDismissed() && !vaultName) {
        vaultPromptOpen = true
      }
    })()
  })

  function groupHeading(skater: string): string {
    return skater.trim() || 'Unassigned'
  }

  function subtitle(row: LibraryProgramRef): string {
    const parts: string[] = []
    if (row.skater) parts.push(row.skater)
    if (row.season) parts.push(formatSeasonShort(row.season))
    const modified = row.lastModifiedAt
    if (modified) parts.push(`modified ${formatWhen(modified)}`)
    return parts.join(' · ')
  }

  function formatWhen(ms: number): string {
    const d = new Date(ms)
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  }

  function dismissVaultNudge() {
    vaultPromptOpen = false
    dismissVaultPrompt()
  }

  function selectRow(row: LibraryProgramRef) {
    selectedId = row.documentId
  }

  function onRowDblClick(row: LibraryProgramRef) {
    if (!row.stale) onOpenProgram(row)
  }

  function onSkaterFilter(key: string | undefined) {
    skaterFilter = key
    const visible =
      key === undefined
        ? programs
        : (groups.get(key) ?? [])
    if (visible.length && !visible.some((p) => p.documentId === selectedId)) {
      selectedId = visible[0].documentId
    }
  }
</script>

<div class="library">
  <div class="library-body" class:has-detail={Boolean(selected)}>
    <LibraryAthleteRail
      groupKeys={sortedGroupKeys}
      {groups}
      filterKey={skaterFilter}
      onFilter={onSkaterFilter}
    />

    <section class="master" aria-label="Programs">
      {#if loading}
        <p class="muted">Loading programs…</p>
      {:else}
        {#if continueSession}
          <section class="continue-card glass-card glass-bounded" aria-label="Continue session">
            <div class="continue-copy">
              <p class="continue-label">Continue</p>
              <h2 class="continue-title">{continueSession.title}</h2>
              <p class="continue-meta data">
                Last worked on · {formatVersionWhen(continueSession.savedAt)}
              </p>
              <p class="continue-note">Resume where you left off in this browser.</p>
            </div>
            <button
              type="button"
              class="btn-primary continue-btn"
              onclick={() => onContinue(continueSession!.documentId)}
            >
              Continue
            </button>
          </section>
        {/if}
        {#if !hasCoachPrograms}
          <div class="empty onboarding-empty">
            <p class="empty-title">Plan and share figure skating programs</p>
            <p class="empty-lead">
              EDGES is a choreography planning canvas. Programs are `.edges` files you keep on your
              device — send one to another coach and they open it here.
            </p>
            <div class="empty-actions">
              <button type="button" class="btn-primary" onclick={onNewProgram}>New program</button>
              <button type="button" class="btn-secondary" onclick={onOpenEdges}>Open .edges…</button>
            </div>
            {#if documentStorage.fsaaAvailable()}
              <p class="empty-hint">Or choose your vault folder from the header to scan for programs.</p>
            {:else}
              <p class="empty-hint">
                Open and save `.edges` files individually here — Chrome or Edge also let you
                point at a whole folder to auto-detect programs.
              </p>
            {/if}
          </div>
        {/if}
        {#if programs.length}
        {#if demoPrograms.length}
          <ul class="program-list demo-list">
            {#each demoPrograms as row (row.documentId)}
              {@const dur = durabilityById[row.documentId]}
              <li>
                <div
                  class="row glass-card glass-bounded demo-row"
                  class:selected={selectedId === row.documentId}
                  role="button"
                  tabindex="0"
                  onclick={() => selectRow(row)}
                  ondblclick={() => onRowDblClick(row)}
                  onkeydown={(e) => e.key === 'Enter' && selectRow(row)}
                >
                  <div class="row-main">
                    <span class="row-title">{row.title ?? row.displayName.replace(/\.edges$/i, '')}</span>
                    <span class="row-sub data">Bundled demo program — not your athlete's file</span>
                    <div class="badges">
                      <span class="chip demo">Demo</span>
                      <span class="chip ruleset">{rulesetChipLabel(row)}</span>
                      {#if row.library?.tss != null}
                        <span class="chip tss data">TSS {formatDecimal(row.library.tss)}</span>
                      {:else}
                        <span class="chip muted-chip">TSS —</span>
                      {/if}
                      <span class="chip compliance" data-status={row.library?.complianceStatus ?? 'unknown'}>
                        {complianceBadgeLabel(row.library?.complianceStatus)}
                      </span>
                      {#if dur}
                        <span class="chip durability" data-kind={dur.kind}>{dur.label}</span>
                      {/if}
                    </div>
                  </div>
                  {#snippet demoRowMenu()}
                    <button type="button" class="menu-item" onclick={() => onOpenProgram(row)}>Open</button>
                    <button type="button" class="menu-item" onclick={() => navigator.clipboard?.writeText(row.displayName)}>Show filename</button>
                    <button type="button" class="menu-item danger" onclick={() => onRemoveFromLibrary(row.documentId)}>
                      Remove from library
                    </button>
                  {/snippet}
                  <MenuButton label="Program actions" menu={demoRowMenu} />
                </div>
              </li>
            {/each}
          </ul>
        {/if}
        {#if skaterFilter !== undefined}
        <ul class="program-list">
          {#each filteredRows as row (row.documentId)}
            {@const dur = durabilityById[row.documentId]}
            <li>
              <div
                class="row glass-card glass-bounded"
                class:selected={selectedId === row.documentId}
                class:stale={row.stale}
                role="button"
                tabindex="0"
                onclick={() => selectRow(row)}
                ondblclick={() => onRowDblClick(row)}
                onkeydown={(e) => e.key === 'Enter' && selectRow(row)}
              >
                <div class="row-main">
                  <span class="row-title">{row.title ?? row.displayName.replace(/\.edges$/i, '')}</span>
                  <span class="row-sub data">{subtitle(row)}</span>
                  <div class="badges">
                    <span class="chip ruleset">{rulesetChipLabel(row)}</span>
                    {#if row.library?.tss != null}
                      <span class="chip tss data">TSS {formatDecimal(row.library.tss)}</span>
                    {:else}
                      <span class="chip muted-chip">TSS —</span>
                    {/if}
                    <span class="chip compliance" data-status={row.library?.complianceStatus ?? 'unknown'}>
                      {complianceBadgeLabel(row.library?.complianceStatus)}
                    </span>
                    {#if dirtyRecoveryIds.has(row.documentId)}
                      <span class="chip unsaved">Unsaved changes</span>
                    {/if}
                    {#if dur}
                      <span class="chip durability" data-kind={dur.kind}>{dur.label}</span>
                    {/if}
                  </div>
                </div>
                {#snippet rowMenu()}
                  <button type="button" class="menu-item" disabled={row.stale} onclick={() => onOpenProgram(row)}>Open</button>
                  {#if row.stale}
                    <button type="button" class="menu-item" onclick={() => onRelocate(row)}>Choose file…</button>
                  {/if}
                  <button type="button" class="menu-item" onclick={() => navigator.clipboard?.writeText(row.displayName)}>Show filename</button>
                  <button type="button" class="menu-item danger" onclick={() => onRemoveFromLibrary(row.documentId)}>
                    Remove from library
                  </button>
                {/snippet}
                <MenuButton label="Program actions" menu={rowMenu} />
              </div>
            </li>
          {/each}
        </ul>
      {:else}
        {#each filteredGroupKeys as skaterKey}
          <h2 class="group-heading">{groupHeading(skaterKey)}</h2>
          <ul class="program-list">
            {#each groups.get(skaterKey) ?? [] as row (row.documentId)}
              {@const dur = durabilityById[row.documentId]}
              <li>
                <div
                  class="row glass-card glass-bounded"
                  class:selected={selectedId === row.documentId}
                  class:stale={row.stale}
                  role="button"
                  tabindex="0"
                  onclick={() => selectRow(row)}
                  ondblclick={() => onRowDblClick(row)}
                  onkeydown={(e) => e.key === 'Enter' && selectRow(row)}
                >
                  <div class="row-main">
                    <span class="row-title">{row.title ?? row.displayName.replace(/\.edges$/i, '')}</span>
                    <span class="row-sub data">{subtitle(row)}</span>
                    <div class="badges">
                      <span class="chip ruleset">{rulesetChipLabel(row)}</span>
                      {#if row.library?.tss != null}
                        <span class="chip tss data">TSS {formatDecimal(row.library.tss)}</span>
                      {:else}
                        <span class="chip muted-chip">TSS —</span>
                      {/if}
                      <span class="chip compliance" data-status={row.library?.complianceStatus ?? 'unknown'}>
                        {complianceBadgeLabel(row.library?.complianceStatus)}
                      </span>
                      {#if dirtyRecoveryIds.has(row.documentId)}
                      <span class="chip unsaved">Unsaved changes</span>
                    {/if}
                    {#if dur}
                        <span class="chip durability" data-kind={dur.kind}>{dur.label}</span>
                      {/if}
                    </div>
                  </div>
                  {#snippet rowMenu()}
                    <button type="button" class="menu-item" disabled={row.stale} onclick={() => onOpenProgram(row)}>Open</button>
                    {#if row.stale}
                      <button type="button" class="menu-item" onclick={() => onRelocate(row)}>Choose file…</button>
                    {/if}
                    <button type="button" class="menu-item" onclick={() => navigator.clipboard?.writeText(row.displayName)}>Show filename</button>
                    <button type="button" class="menu-item danger" onclick={() => onRemoveFromLibrary(row.documentId)}>
                      Remove from library
                    </button>
                  {/snippet}
                  <MenuButton label="Program actions" menu={rowMenu} />
                </div>
              </li>
            {/each}
          </ul>
        {/each}
        {/if}
        {/if}
      {/if}
    </section>

    {#if selected}
      <aside class="detail-pane" aria-label="Program preview">
        <div class="detail-shell glass-card glass-bounded">
          <header class="detail-header material-shell-pane-header" data-surface="paneHeader">
            <h2 class="detail-header-title">{selected.title ?? selected.displayName.replace(/\.edges$/i, '')}</h2>
          </header>
          <div class="detail-scroll">
            <p class="detail-sub data">{subtitle(selected)}</p>
            <p class="detail-file data">{selected.displayName}</p>

            <section class="desk-defaults" aria-label="Preview defaults">
              <div class="desk-defaults-head">
                <p class="section-label">Preview defaults</p>
                <button type="button" class="inline-btn desk-change" onclick={() => openSettings('data')}>
                  Change…
                </button>
              </div>
              <p class="desk-defaults-hint">
                PCS estimates and new programs use your local athlete profile. Skater names on each file are separate.
              </p>
              {#if $athleteProfile}
                <p class="desk-name">{$athleteProfile.label}</p>
                <p class="desk-meta data">
                  {#if deskCategory}{deskCategory}{/if}
                  {#if $athleteProfile.age != null}
                    {#if deskCategory} · {/if}{$athleteProfile.age} yrs
                  {/if}
                </p>
              {:else}
                <p class="muted">No profile loaded — forecasts show dashes until you set defaults in Settings.</p>
              {/if}
              {#if manifestSkaterNote}
                <p class="desk-file-note data">{manifestSkaterNote}</p>
              {/if}
              <p class="desk-footnote">Level and roster: Settings → Data, or Context → Athlete after you open a program.</p>
            </section>

            <section class="detail-card">
              <p class="section-label">Forecast</p>
              {#if selected.library?.tss != null}
                <p class="tss-line"><span class="tss-label">TSS</span> <span class="tss-value data">{formatDecimal(selected.library.tss)}</span></p>
                <p class="equation data">
                  TES {formatDecimal(selected.library.tes ?? 0)} + PCS {formatDecimal(selected.library.pcs ?? 0)} = TSS {formatDecimal(selected.library.tss)}
                </p>
              {:else}
                <p class="muted">No score on file — open the program or set preview defaults above to refresh.</p>
              {/if}
            </section>

            <section class="detail-card">
              <p class="section-label">Compliance</p>
              <p>{rulesetChipLabel(selected)}{#if selected.library?.overlayLabel} · {selected.library.overlayLabel}{/if}</p>
              <p class="compliance-status" data-status={selected.library?.complianceStatus ?? 'unknown'}>
                {complianceBadgeLabel(selected.library?.complianceStatus)}
                {#if selected.library?.complianceFailCount}
                  · {selected.library.complianceFailCount} issue(s)
                {/if}
              </p>
              {#if selected.library?.topFindings?.length}
                <ul class="findings">
                  {#each selected.library.topFindings as msg}
                    <li>{msg}</li>
                  {/each}
                </ul>
              {/if}
              <p class="hint">Full checks in Protocol after you open the program.</p>
            </section>
          </div>
          <footer class="detail-footer">
            <button type="button" class="btn-primary open-btn" disabled={selected.stale} onclick={() => onOpenProgram(selected)}>Open</button>
          </footer>
        </div>
      </aside>
    {/if}
  </div>
</div>

{#if vaultPromptOpen}
  <div class="vault-prompt-stage" role="presentation">
    <div class="vault-prompt overlay-shell material-shell-overlay" role="dialog" aria-modal="true" aria-labelledby="vault-prompt-title">
      <h2 id="vault-prompt-title">Choose your programs folder?</h2>
      <p>Point EDGES at the folder where you keep `.edges` files. You can skip and use recents until you are ready.</p>
      <footer class="vault-prompt-actions">
        <button type="button" class="btn-secondary" onclick={dismissVaultNudge}>Not now</button>
        <button type="button" class="btn-primary" onclick={chooseVault}>Choose folder…</button>
      </footer>
    </div>
  </div>
{/if}

<style>
  .library {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    /* Inherit launch-shell .studio-field — void tint + dot grid (same as Studio workspace). */
    background: transparent;
  }
  .library-body {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(180px, 220px) minmax(0, 1fr);
    min-height: 0;
    overflow: hidden;
  }
  .library-body.has-detail {
    grid-template-columns: minmax(180px, 220px) minmax(280px, 1fr) minmax(260px, 360px);
  }
  .master {
    overflow: auto;
    padding: 12px 16px 24px 8px;
    min-width: 0;
  }
  .continue-card {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 16px;
    padding: 14px 16px;
    border-radius: var(--material-pane-radius, var(--control-radius));
  }
  .continue-copy {
    min-width: 0;
  }
  .continue-label {
    margin: 0 0 4px;
    font-size: var(--type-caption);
    font-weight: 600;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .continue-title {
    margin: 0 0 6px;
    font-size: var(--type-lg);
    font-weight: 600;
    color: var(--text);
    line-height: 1.25;
  }
  .continue-meta {
    margin: 0;
    font-size: var(--type-sm);
    color: var(--edge);
  }
  .continue-note {
    margin: 8px 0 0;
    font-size: var(--type-caption);
    line-height: 1.4;
    color: var(--edge);
    max-width: 42ch;
  }
  .continue-btn {
    flex: 0 0 auto;
    align-self: center;
    min-height: var(--control-height-button);
    padding: var(--control-padding-y) 14px;
    font-size: var(--type-sm);
    cursor: pointer;
  }
  .group-heading {
    margin: 16px 0 8px;
    font-size: var(--type-caption);
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--edge);
    font-weight: 600;
  }
  .program-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .demo-list {
    margin-bottom: 12px;
  }
  .demo-row {
    border-color: color-mix(in oklch, var(--accent) 28%, var(--border-frost));
  }
  .chip.demo {
    border-color: color-mix(in oklch, var(--accent) 45%, transparent);
    color: var(--accent);
    font-weight: 600;
  }
  .onboarding-empty {
    margin-bottom: 16px;
  }
  .row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 10px 12px;
    border-radius: var(--control-radius);
    cursor: pointer;
    text-align: left;
  }
  .row.selected {
    border-color: var(--active-accent-border);
    border-top-color: var(--active-accent-border);
    background: var(--hover-accent-row);
  }
  .row.stale {
    opacity: 0.65;
  }
  .row-main {
    flex: 1;
    min-width: 0;
  }
  .row-title {
    display: block;
    font-size: var(--type-md-plus);
    font-weight: 600;
    color: var(--text);
  }
  .row-sub {
    display: block;
    font-size: var(--type-md);
    color: var(--edge);
    margin-top: 2px;
  }
  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
  }
  .chip {
    font-size: var(--type-caption);
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid var(--border-frost);
    background: var(--surface-frost);
    color: var(--text);
  }
  .chip.muted-chip {
    color: var(--edge);
  }
  .chip.compliance[data-status='pass'] {
    border-color: var(--border-success);
  }
  .chip.compliance[data-status='warn'] {
    border-color: var(--border-warn);
  }
  .chip.compliance[data-status='fail'] {
    border-color: var(--border-error);
  }
  .chip.compliance[data-status='deferred'] {
    border-color: var(--border-frost-strong);
    color: var(--edge);
    font-style: italic;
  }
  .chip.unsaved {
    border-color: var(--border-warn);
    color: var(--text);
  }
  .chip.durability[data-kind='file_saved'] {
    border-color: var(--border-success-subtle);
  }
  .chip.durability[data-kind='file_missing'] {
    border-color: var(--border-error);
    color: var(--status-error);
  }
  .chip.durability[data-kind='file_permission_needed'],
  .chip.durability[data-kind='file_unsaved'] {
    border-color: var(--border-warn-subtle);
    color: var(--warn);
  }
  .chip.durability[data-kind='recovery_only'] {
    color: var(--edge);
  }
  .detail-pane {
    min-height: 0;
    padding: 12px 12px 12px 0;
    display: flex;
    flex-direction: column;
  }
  .detail-shell {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    border-radius: var(--material-pane-radius, 20px);
    overflow: hidden;
  }
  .detail-header {
    padding: 10px 14px;
    border-bottom: 1px solid var(--border-frost-chip);
    flex-shrink: 0;
  }
  .detail-header-title {
    margin: 0;
    font-size: var(--type-md-plus);
    font-weight: 600;
    color: var(--text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .detail-scroll {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 14px;
  }
  .detail-sub,
  .detail-file {
    margin: 0 0 8px;
    font-size: var(--type-md);
    color: var(--edge);
  }
  .desk-defaults,
  .detail-card {
    padding: 12px;
    border-radius: var(--control-radius);
    border: 1px solid var(--border-frost-chip);
    background: var(--surface-glass-faint);
    color: var(--text);
  }
  .desk-defaults {
    margin-top: 4px;
  }
  .desk-defaults-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
  }
  .desk-defaults-head .section-label {
    margin: 0;
  }
  .desk-change {
    flex-shrink: 0;
    font-size: var(--type-caption);
  }
  .desk-defaults-hint {
    margin: 0 0 10px;
    font-size: var(--type-caption);
    line-height: 1.45;
    color: var(--edge);
  }
  .desk-name {
    margin: 0 0 2px;
    font-size: var(--type-md-plus);
    font-weight: 600;
    color: var(--text);
  }
  .desk-meta {
    margin: 0;
    font-size: var(--type-md);
    color: var(--edge);
  }
  .desk-file-note {
    margin: 10px 0 0;
    font-size: var(--type-caption);
    line-height: 1.45;
    color: var(--text);
  }
  .desk-footnote {
    margin: 10px 0 0;
    font-size: var(--type-caption);
    line-height: 1.45;
    color: var(--edge);
  }
  .detail-card {
    margin-top: 12px;
  }
  .section-label {
    font-size: var(--type-caption);
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--edge);
    margin: 0 0 8px;
    font-weight: 600;
  }
  .tss-line {
    margin: 0 0 4px;
  }
  .tss-value {
    font-size: calc(24px * var(--ui-scale, 1));
    font-weight: 600;
    color: var(--text);
  }
  .equation {
    font-size: var(--type-md);
    color: var(--edge);
    margin: 0;
  }
  .compliance-status {
    margin: 4px 0 0;
    color: var(--text);
  }
  .compliance-status[data-status='pass'] {
    color: var(--status-success-text);
  }
  .compliance-status[data-status='warn'] {
    color: var(--warn);
  }
  .compliance-status[data-status='fail'] {
    color: var(--status-error);
  }
  .compliance-status[data-status='deferred'] {
    color: var(--edge);
    font-style: italic;
  }
  .findings {
    margin: 8px 0;
    padding-left: 18px;
    font-size: var(--type-md);
    color: var(--text);
  }
  .hint,
  .muted {
    font-size: var(--type-md);
    color: var(--edge);
    margin: 8px 0 0;
  }
  .detail-footer {
    flex-shrink: 0;
    padding: 12px 14px 14px;
    border-top: 1px solid var(--border-frost-chip);
  }
  .btn-primary,
  .btn-secondary {
    border: 1px solid var(--border-frost-strong);
    padding: 8px 14px;
    font-size: var(--type-md);
    font-family: inherit;
    cursor: pointer;
    border-radius: var(--control-radius);
    color: var(--text);
  }
  .btn-primary {
    background: var(--surface-accent-emphasis);
    border-color: var(--active-accent-border);
    font-weight: 600;
  }
  .btn-secondary {
    background: var(--surface-input-overlay);
  }
  .open-btn {
    width: 100%;
  }
  .empty {
    text-align: center;
    padding: 48px 16px;
  }
  .empty-title {
    font-size: var(--type-lg);
    margin: 0 0 8px;
    color: var(--text);
  }
  .empty-lead {
    color: var(--edge);
    max-width: 400px;
    margin: 0 auto 20px;
  }
  .empty-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    justify-content: center;
    margin-bottom: 12px;
  }
  .empty-hint {
    color: var(--edge);
    font-size: var(--type-sm);
    max-width: 400px;
    margin: 0 auto;
  }
  .vault-prompt h2 {
    margin: 0 0 8px;
    font-size: var(--type-lg);
    font-weight: 600;
    color: var(--text);
  }
  .vault-prompt p {
    margin: 0;
    font-size: var(--type-md);
    line-height: 1.45;
    color: var(--edge);
  }
  .vault-prompt-stage {
    position: fixed;
    inset: 0;
    z-index: 1200;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: var(--surface-ink-muted);
  }
  .vault-prompt {
    max-width: 420px;
    padding: 20px;
    border-radius: var(--material-overlay-radius, 12px);
  }
  .vault-prompt-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
  }
  @media (max-width: 960px) {
    .library-body,
    .library-body.has-detail {
      grid-template-columns: minmax(160px, 200px) minmax(0, 1fr);
    }
    .detail-pane {
      display: none;
    }
  }
  @media (max-width: 720px) {
    .library-body,
    .library-body.has-detail {
      grid-template-columns: 1fr;
    }
    :global(.athlete-rail) {
      margin: 8px 8px 0 !important;
      max-height: 160px;
    }
  }
</style>
