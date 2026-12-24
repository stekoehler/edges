<script lang="ts">
  import {
    listRequirementsProfiles,
    type RequirementsProfile,
  } from '../../data/registry'
  import {
    effectiveProfileReview,
    signOffProfile,
    clearProfileReview,
    type ProfileReview,
  } from '../../compliance/profileReview'
  import {
    fixtureIdsForProfile,
    profileHasGoldFixtures,
    runProfileFixtureSuite,
    type ProfileFixtureSuiteResult,
  } from '../../compliance/profileFixtureRunner'
  import SettingsSection from './SettingsSection.svelte'
  import './settingsForm.css'

  type DimensionTab =
    | 'overview'
    | 'duration'
    | 'jumps'
    | 'spins'
    | 'sequences'
    | 'elements'
    | 'notPermitted'

  const DIMENSION_TABS: { id: DimensionTab; label: string; short: string }[] = [
    { id: 'overview', label: 'Overview', short: 'Overview' },
    { id: 'duration', label: 'Duration', short: 'Duration' },
    { id: 'jumps', label: 'Jumps', short: 'Jumps' },
    { id: 'spins', label: 'Spins', short: 'Spins' },
    { id: 'sequences', label: 'Sequences', short: 'Seq' },
    { id: 'elements', label: 'Elements', short: 'Elem' },
    { id: 'notPermitted', label: 'Not permitted', short: 'N/A' },
  ]

  const profiles = listRequirementsProfiles()

  let selectedId = $state(profiles[0]?.profileId ?? '')
  let dimensionTab = $state<DimensionTab>('overview')
  let reviewTick = $state(0)
  let signOffNotes = $state('')
  let fixtureResult = $state<ProfileFixtureSuiteResult | null>(null)
  let listOnly = $state(false)

  let filterSeason = $state('all')
  let filterDiscipline = $state('all')
  let filterSegment = $state('all')
  let filterReview = $state<'all' | 'pending' | 'signed_off'>('all')

  function reviewFor(profile: RequirementsProfile): ProfileReview {
    reviewTick
    return effectiveProfileReview(profile.profileId, profile.review)
  }

  const filteredProfiles = $derived(
    profiles.filter((p) => {
      if (filterSeason !== 'all' && p.season !== filterSeason) return false
      if (filterDiscipline !== 'all' && p.discipline !== filterDiscipline) return false
      if (filterSegment !== 'all' && p.segment !== filterSegment) return false
      const rev = reviewFor(p)
      if (filterReview === 'pending' && rev.status === 'signed_off') return false
      if (filterReview === 'signed_off' && rev.status !== 'signed_off') return false
      return true
    }),
  )

  const selected = $derived(profiles.find((p) => p.profileId === selectedId) ?? null)
  const selectedReview = $derived(selected ? reviewFor(selected) : null)

  const seasonOptions = $derived([...new Set(profiles.map((p) => p.season).filter(Boolean))].sort())
  const disciplineOptions = $derived(
    [...new Set(profiles.map((p) => p.discipline).filter(Boolean))].sort(),
  )

  function selectProfile(id: string) {
    selectedId = id
    dimensionTab = 'overview'
    fixtureResult = null
    signOffNotes = ''
    const p = profiles.find((x) => x.profileId === id)
    if (p) signOffNotes = reviewFor(p).notes ?? ''
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 32rem)').matches) {
      listOnly = true
    }
  }

  function runFixtures() {
    if (!selected) return
    fixtureResult = runProfileFixtureSuite(selected.profileId)
  }

  function onSignOff() {
    if (!selected) return
    const ids = fixtureIdsForProfile(selected.profileId)
    signOffProfile(selected.profileId, signOffNotes, ids)
    reviewTick++
  }

  function onClearSignOff() {
    if (!selected) return
    clearProfileReview(selected.profileId)
    reviewTick++
    signOffNotes = ''
  }

  function exportProfileJson() {
    if (!selected) return
    const review = reviewFor(selected)
    const payload = { ...selected, review }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${selected.profileId}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function spinMatchLabel(match: { op: string; value?: string; values?: string[] }): string {
    if (match.op === 'abbrev_in') return (match.values ?? []).join(', ')
    if (match.op === 'prefix') return `prefix "${match.value ?? ''}"`
    if (match.op === 'contains') return `contains "${match.value ?? ''}"`
    if (match.op === 'abbrev_not_prefix') return `abbrev not prefix "${match.value ?? ''}"`
    return match.op
  }

  function profileLabel(p: RequirementsProfile): string {
    const cat = p.category ? `${p.category.slice(0, 1).toUpperCase()}${p.category.slice(1)}` : ''
    const seg = p.segment === 'short' ? 'SP' : p.segment === 'free' ? 'FS' : p.segment ?? ''
    const g = p.gender === 'ladies' ? 'L' : p.gender === 'men' ? 'M' : p.gender ?? ''
    return [cat, g, seg, p.season?.replace('20', '').replace('-', '–')].filter(Boolean).join(' ')
  }
</script>

<div class="compliance-profiles" class:list-only={listOnly}>
  <div class="master" class:hidden={listOnly}>
    <SettingsSection title="Filters">
      <div class="filter-grid">
        <label>
          <span class="filter-label">Season</span>
          <select class="ui-select" bind:value={filterSeason}>
            <option value="all">All</option>
            {#each seasonOptions as s}
              <option value={s}>{s}</option>
            {/each}
          </select>
        </label>
        <label>
          <span class="filter-label">Discipline</span>
          <select class="ui-select" bind:value={filterDiscipline}>
            <option value="all">All</option>
            {#each disciplineOptions as d}
              <option value={d}>{d}</option>
            {/each}
          </select>
        </label>
        <label>
          <span class="filter-label">Segment</span>
          <select class="ui-select" bind:value={filterSegment}>
            <option value="all">All</option>
            <option value="short">Short</option>
            <option value="free">Free</option>
          </select>
        </label>
        <label>
          <span class="filter-label">Review</span>
          <select class="ui-select" bind:value={filterReview}>
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="signed_off">Signed off</option>
          </select>
        </label>
      </div>
    </SettingsSection>

    <SettingsSection title="Bundled profiles ({filteredProfiles.length})">
      <ul class="profile-list" role="listbox" aria-label="Requirements profiles">
        {#each filteredProfiles as p (p.profileId)}
          {@const rev = reviewFor(p)}
          <li>
            <button
              type="button"
              class="profile-item"
              class:active={p.profileId === selectedId}
              onclick={() => selectProfile(p.profileId)}
            >
              <span class="profile-item-label">{profileLabel(p)}</span>
              <span
                class="review-badge"
                class:signed={rev.status === 'signed_off'}
              >
                {rev.status === 'signed_off' ? 'signed off' : 'pending'}
              </span>
            </button>
          </li>
        {/each}
      </ul>
    </SettingsSection>
  </div>

  {#if selected}
    <div class="detail">
      <div class="detail-header">
        {#if listOnly}
          <button type="button" class="back-btn" onclick={() => (listOnly = false)}>← Profiles</button>
        {/if}
        <div class="detail-title">
          <code class="profile-id">{selected.profileId}</code>
          <span class="meta">{selected.status} · v{selected.version}</span>
        </div>
      </div>

      <div class="dimension-tab-bar" role="tablist" aria-label="Profile dimensions">
        {#each DIMENSION_TABS as tab (tab.id)}
          <button
            type="button"
            role="tab"
            class="dimension-tab"
            class:active={dimensionTab === tab.id}
            aria-selected={dimensionTab === tab.id}
            title={tab.label}
            onclick={() => (dimensionTab = tab.id)}
          >
            <span class="tab-long">{tab.label}</span>
            <span class="tab-short">{tab.short}</span>
          </button>
        {/each}
      </div>

      <div class="detail-body">
      <div class="dimension-panel">
        {#if dimensionTab === 'overview'}
          <dl class="field-dl">
            <dt>Discipline</dt><dd>{selected.discipline ?? '—'}</dd>
            <dt>Segment</dt><dd>{selected.segment ?? '—'}</dd>
            <dt>Category</dt><dd>{selected.category ?? '—'}</dd>
            <dt>Gender</dt><dd>{selected.gender ?? '—'}</dd>
            <dt>Season</dt><dd>{selected.season ?? '—'}</dd>
            <dt>Source</dt><dd class="source">{selected.source}</dd>
          </dl>
          {#if selected.requiredElements?.length}
            <p class="subhead">Required elements (informational)</p>
            <ul class="bullet-list">
              {#each selected.requiredElements as item}<li>{item}</li>{/each}
            </ul>
          {/if}
          {#if selected.wellBalanced?.length}
            <p class="subhead">Well-balanced (informational)</p>
            <ul class="bullet-list">
              {#each selected.wellBalanced as item}<li>{item}</li>{/each}
            </ul>
          {/if}
        {:else if dimensionTab === 'duration'}
          <p class="field-line">
            Target <strong>{selected.durationSec.target}s</strong> ±
            <strong>{selected.durationSec.toleranceSec}s</strong>
          </p>
        {:else if dimensionTab === 'jumps'}
          {#if selected.jumps}
            <dl class="field-dl">
              {#if selected.jumps.passes != null}<dt>Jump elements</dt><dd>{selected.jumps.passesAreMaximum ? 'up to ' : ''}{selected.jumps.passes}</dd>{/if}
              {#if selected.jumps.boxes != null}<dt>Boxes</dt><dd>{selected.jumps.boxes}</dd>{/if}
              {#if selected.jumps.requiredAxel?.code}<dt>Required axel</dt><dd>{selected.jumps.requiredAxel.code}</dd>{/if}
              {#if selected.jumps.requiredAxel?.axelType}<dt>Required axel</dt><dd>Any axel type</dd>{/if}
              {#if selected.jumps.requiredAxel?.soloCodes}<dt>Solo Axel</dt><dd>{selected.jumps.requiredAxel.soloCodes.join(' or ')}</dd>{/if}
              {#if selected.jumps.soloJump?.codes}<dt>Solo jump</dt><dd>{selected.jumps.soloJump.codes.join(' or ')}</dd>{/if}
              {#if selected.jumps.soloJump?.rotations}<dt>Solo jump</dt><dd>{selected.jumps.soloJump.rotations.join(' or ')} revolutions</dd>{/if}
              {#if selected.jumps.soloNonAxel?.min != null}<dt>Solo non-axel min</dt><dd>{selected.jumps.soloNonAxel.min}</dd>{/if}
              {#if selected.jumps.combination?.count != null}<dt>Combinations</dt><dd>{selected.jumps.combination.count}</dd>{/if}
            </dl>
            {#if selected.jumps.boxBlockingRule}
              <p class="note">{selected.jumps.boxBlockingRule}</p>
            {/if}
          {:else}
            <p class="empty-dim">No jump rules in profile.</p>
          {/if}
        {:else if dimensionTab === 'spins'}
          {#if selected.spins}
            <dl class="field-dl">
              {#if selected.spins.count != null}<dt>Spin count</dt><dd>{selected.spins.count}</dd>{/if}
              {#if selected.spins.distinctAbbrev}<dt>Distinct abbrev</dt><dd>Yes</dd>{/if}
            </dl>
            {#each selected.spins.requirements ?? [] as req}
              <div class="spin-req">
                <strong>{req.must ?? req.id}</strong>
                {#if req.match}
                  <span class="match-hint">({spinMatchLabel(req.match)})</span>
                {/if}
                {#if req.note}<p class="note">{req.note}</p>{/if}
              </div>
            {/each}
          {:else}
            <p class="empty-dim">No spin rules in profile.</p>
          {/if}
        {:else if dimensionTab === 'sequences'}
          <dl class="field-dl">
            <dt>Step sequences</dt>
            <dd>{selected.sequences?.stepSequence?.count ?? 0}</dd>
            <dt>Choreo sequences</dt>
            <dd>{selected.sequences?.choreoSequence?.count ?? 0}</dd>
          </dl>
        {:else if dimensionTab === 'elements'}
          {#if selected.elements}
            <dl class="field-dl">
              {#if selected.elements.passes != null}<dt>Scored elements</dt><dd>{selected.elements.passes}</dd>{/if}
            </dl>
            {#each Object.entries(selected.elements.typeMins ?? {}) as [type, min]}
              <p class="field-line">At least <strong>{min}</strong> × {type}</p>
            {/each}
          {:else}
            <p class="empty-dim">No element slot rules.</p>
          {/if}
        {:else if dimensionTab === 'notPermitted'}
          {#if selected.notPermitted?.choreoSequence}
            <p class="field-line">Choreographic sequence <strong>not permitted</strong></p>
          {/if}
          {#if selected.notPermitted?.stepSequence}
            <p class="field-line">Step sequence <strong>not permitted</strong></p>
          {/if}
          {#if !selected.notPermitted?.choreoSequence && !selected.notPermitted?.stepSequence}
            <p class="empty-dim">No explicit not-permitted rules.</p>
          {/if}
          {#if selected.notPermitted?.note}<p class="note">{selected.notPermitted.note}</p>{/if}
        {/if}
      </div>

      <SettingsSection title="Gold fixtures">
        {#if profileHasGoldFixtures(selected.profileId)}
          <div class="settings-actions">
            <button type="button" class="settings-reset-btn" onclick={runFixtures}>Run gold fixtures</button>
          </div>
          {#if fixtureResult}
            <p class="fixture-summary" class:pass={fixtureResult.allPassed} class:fail={!fixtureResult.allPassed}>
              {fixtureResult.allPassed
                ? `All ${fixtureResult.runs.length} runs passed`
                : `${fixtureResult.runs.filter((r) => !r.passed).length} run(s) failed`}
            </p>
            <ul class="fixture-runs">
              {#each fixtureResult.runs as run}
                <li class:pass={run.passed} class:fail={!run.passed}>
                  <span class="run-label">{run.label}</span>
                  <span class="run-verdict">
                    {run.compliant ? 'compliant' : 'non-compliant'}
                    {#if run.passed}✓{:else}✗{/if}
                  </span>
                  <ul class="finding-list">
                    {#each run.findings.filter((f) => f.status === 'FAIL') as f}
                      <li class="fail-finding">{f.message}</li>
                    {/each}
                  </ul>
                </li>
              {/each}
            </ul>
          {/if}
        {:else}
          <p class="settings-placeholder">No gold fixture mapped for this profile yet.</p>
        {/if}
      </SettingsSection>

      <SettingsSection title="Sign-off">
        {#if selectedReview}
          <p class="review-status" class:signed={selectedReview.status === 'signed_off'}>
            Status: <strong>{selectedReview.status === 'signed_off' ? 'Signed off' : 'Pending'}</strong>
            {#if selectedReview.signedOffAt}
              · {new Date(selectedReview.signedOffAt).toLocaleDateString()}
            {/if}
          </p>
        {/if}
        <label class="notes-field">
          <span class="filter-label">Notes</span>
          <textarea class="ui-textarea" rows="3" bind:value={signOffNotes} placeholder="Handbook page refs, caveats…"></textarea>
        </label>
        <div class="settings-actions">
          <button type="button" class="settings-reset-btn settings-reset-btn--primary" onclick={onSignOff}>Sign off</button>
          <button type="button" class="settings-reset-btn" onclick={onClearSignOff}>Clear sign-off</button>
          <button type="button" class="settings-reset-btn" onclick={exportProfileJson}>Export JSON</button>
        </div>
        <p class="settings-footnote">
          Sign-off saves locally until you export JSON and commit to <code>data/profiles/</code>.
        </p>
      </SettingsSection>
      </div>
    </div>
  {/if}
</div>

<style>
  .compliance-profiles {
    display: grid;
    grid-template-columns: minmax(12rem, 15rem) minmax(0, 1fr);
    gap: 0;
    align-items: stretch;
    min-height: min(36rem, 72vh);
    height: 100%;
    min-width: 0;
  }

  .master {
    padding-right: 12px;
    margin-right: 12px;
    border-right: 1px solid var(--border-frost-subtle);
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 0;
    overflow: hidden;
  }

  @media (max-width: 32rem) {
    .compliance-profiles {
      min-height: 0;
    }
    .compliance-profiles:not(.list-only) {
      grid-template-columns: 1fr;
    }
    .compliance-profiles:not(.list-only) .detail {
      display: none;
    }
    .compliance-profiles.list-only .master {
      display: none;
    }
    .compliance-profiles.list-only .master,
    .compliance-profiles:not(.list-only) .master {
      border-right: none;
      margin-right: 0;
      padding-right: 0;
    }
  }

  .master.hidden {
    display: none;
  }

  .master :global(.settings-section:last-child) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  .master :global(.settings-section:last-child .settings-section-body) {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  .filter-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }

  .filter-label {
    font-size: var(--type-caption);
    font-weight: 500;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: var(--edge);
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .profile-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
    min-height: 8rem;
    overflow: auto;
  }

  .profile-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    width: 100%;
    padding: 5px 6px;
    border: 1px solid transparent;
    border-radius: var(--control-radius);
    background: transparent;
    font: inherit;
    font-size: var(--type-sm);
    color: var(--ink);
    cursor: pointer;
    text-align: left;
  }

  .profile-item:hover {
    background: var(--surface-pane-faint);
  }

  .profile-item.active {
    border-color: var(--border-frost);
    background: var(--surface-pane-faint);
  }

  .profile-item-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .review-badge {
    flex-shrink: 0;
    font-size: var(--type-micro);
    text-transform: uppercase;
    letter-spacing: 0.4px;
    color: var(--warn);
  }

  .review-badge.signed {
    color: var(--success);
  }

  .detail {
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow: hidden;
  }

  .detail-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding-right: 2px;
  }

  .detail-header {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .back-btn {
    align-self: flex-start;
    font-size: var(--type-sm);
    padding: 2px 0;
    border: none;
    background: none;
    color: var(--info);
    cursor: pointer;
  }

  .profile-id {
    font-size: var(--type-caption);
    word-break: break-all;
  }

  .meta {
    display: block;
    font-size: var(--type-caption);
    color: var(--edge);
  }

  .dimension-tab-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    flex-shrink: 0;
  }

  .dimension-tab {
    flex: 0 1 auto;
    padding: 4px 8px;
    font: inherit;
    font-size: var(--type-caption);
    font-weight: 500;
    letter-spacing: 0.35px;
    text-transform: uppercase;
    color: var(--edge);
    border: 1px solid var(--border-frost-subtle);
    border-radius: var(--control-radius);
    background: var(--surface-pane-faint);
    cursor: pointer;
    white-space: nowrap;
  }

  .dimension-tab:hover {
    color: var(--ink);
    border-color: var(--border-frost);
  }

  .dimension-tab.active {
    color: var(--ink);
    border-color: var(--border-accent);
    background: var(--surface-input-glass);
  }

  .dimension-tab .tab-short {
    display: none;
  }

  @media (max-width: 40rem) {
    .dimension-tab .tab-long {
      display: none;
    }
    .dimension-tab .tab-short {
      display: inline;
    }
  }

  .dimension-panel {
    padding: 8px 10px;
    border: 1px solid var(--border-frost-subtle);
    border-radius: var(--control-radius);
    background: var(--surface-pane-faint);
    font-size: var(--type-sm);
    line-height: 1.4;
    min-height: 5rem;
    flex-shrink: 0;
  }

  .field-dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 4px 10px;
    margin: 0;
  }

  .field-dl dt {
    color: var(--edge);
    font-size: var(--type-caption);
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .field-dl dd {
    margin: 0;
  }

  .field-dl .source {
    font-size: var(--type-caption);
    line-height: 1.35;
  }

  .subhead {
    margin: 8px 0 4px;
    font-size: var(--type-caption);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--edge);
  }

  .bullet-list {
    margin: 0;
    padding-left: 1.1rem;
  }

  .field-line,
  .note,
  .empty-dim {
    margin: 0 0 6px;
  }

  .spin-req {
    margin-bottom: 6px;
  }

  .match-hint {
    color: var(--edge);
    font-size: var(--type-caption);
  }

  .fixture-summary.pass {
    color: var(--success);
  }

  .fixture-summary.fail {
    color: var(--warn);
  }

  .fixture-runs {
    list-style: none;
    margin: 6px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .fixture-runs > li {
    padding: 6px;
    border-radius: var(--control-radius);
    border: 1px solid var(--border-frost-subtle);
  }

  .fixture-runs > li.pass {
    border-color: var(--border-success-subtle, var(--border-frost-subtle));
  }

  .fixture-runs > li.fail {
    border-color: var(--border-warn-subtle);
  }

  .run-label {
    font-weight: 500;
  }

  .run-verdict {
    margin-left: 6px;
    font-size: var(--type-caption);
    color: var(--edge);
  }

  .finding-list {
    margin: 4px 0 0;
    padding-left: 1rem;
    font-size: var(--type-caption);
  }

  .fail-finding {
    color: var(--warn);
  }

  .notes-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
  }

  .ui-textarea {
    width: 100%;
    min-height: 2.5rem;
    padding: 5px 7px;
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    font: inherit;
    font-size: var(--type-sm);
    resize: vertical;
    box-sizing: border-box;
  }

  .review-status.signed {
    color: var(--success);
  }
</style>
