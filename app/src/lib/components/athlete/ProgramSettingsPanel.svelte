<script lang="ts">
  import { athleteProfile, program, updateProgramContext } from '../../store'
  import { resolveComplianceCategory } from '../../studio/ageGroupResolver'
  import {
    COMPETITION_SEASON_OPTIONS,
    DEFAULT_COMPETITION_SEASON,
    listProfileIdsForDiscipline,
    programContextStatus,
    programGenderOptions,
    readProgramContext,
    readStoredProgramGender,
    rulesetModeForDocument,
    segmentLabel,
    shortProgramInScope,
    type ProgramGender,
  } from '../../studio/rulesetResolver'
  import type { AthleteProfile } from '../../types-athlete'
  import type { ProgramDocument, ProgramSegment, RulesetMode } from '../../types'

  let doc = $state<ProgramDocument | null>(null)
  let athlete = $state<AthleteProfile | null>(null)

  program.subscribe((v) => {
    doc = v
  })
  athleteProfile.subscribe((v) => {
    athlete = v
  })

  const ctx = $derived(doc ? readProgramContext(doc) : null)
  const status = $derived(doc ? programContextStatus(doc) : null)
  const mode = $derived(doc ? rulesetModeForDocument(doc) : 'auto')
  const programGender = $derived(
    doc ? readStoredProgramGender(doc.discipline, doc.competition?.gender) : 'female',
  )
  const genderOptions = $derived(doc ? programGenderOptions(doc.discipline) : ['female', 'male'])
  const genderLocked = $derived(genderOptions.length === 1)
  const profileIds = $derived(doc ? listProfileIdsForDiscipline(doc.discipline) : [])
  const complianceCategory = $derived(
    resolveComplianceCategory(athlete) ?? doc?.competition?.category ?? null,
  )
  const shortEnabled = $derived(shortProgramInScope(complianceCategory))
  const unsupportedDiscipline = $derived(
    doc?.discipline === 'pairs' || doc?.discipline === 'ice_dance',
  )

  const UNSUPPORTED_DISCIPLINES = new Set(['pairs', 'ice_dance'])

  function patch(partial: Parameters<typeof updateProgramContext>[0]) {
    updateProgramContext(partial)
  }

  function onSegmentSelect(segment: ProgramSegment) {
    if (segment === 'short' && !shortEnabled) return
    patch({ segment })
  }

  function onDiscipline(e: Event) {
    const discipline = (e.target as HTMLSelectElement).value
    if (UNSUPPORTED_DISCIPLINES.has(discipline) && discipline !== doc?.discipline) return
    patch({ discipline })
  }

  function onGender(e: Event) {
    patch({ gender: (e.target as HTMLSelectElement).value as ProgramGender })
  }

  function onSeason(e: Event) {
    patch({
      season: (e.target as HTMLSelectElement).value || DEFAULT_COMPETITION_SEASON,
      syncDuration: false,
    })
  }

  function onRulesetMode(e: Event) {
    const rulesetMode = (e.target as HTMLSelectElement).value as RulesetMode
    patch({ rulesetMode })
  }

  function onManualRuleset(e: Event) {
    patch({ rulesetMode: 'manual', rulesetId: (e.target as HTMLSelectElement).value })
  }
</script>

{#if doc && ctx && status}
  <div class="program-settings">
    <p class="lead">
      Competition context for this program. <strong>Short / Free</strong> is in the top bar; requirements
      category follows skater level on the Athlete tab.
    </p>

    <div class="segment-row" aria-label="Program segment">
      <span class="label-field">Segment</span>
      {#each ['short', 'free'] as seg (seg)}
        {@const segDisabled = seg === 'short' && !shortEnabled}
        <button
          type="button"
          class="seg-btn"
          class:active={ctx.segment === seg}
          class:unavailable={segDisabled}
          disabled={segDisabled}
          title={segDisabled ? 'No Short Program for this age group' : undefined}
          onclick={() => onSegmentSelect(seg as ProgramSegment)}
        >
          {segmentLabel(seg as ProgramSegment)}
        </button>
      {/each}
    </div>

    {#if unsupportedDiscipline}
      <p class="warn-block">
        {doc.discipline === 'pairs' ? 'Pairs' : 'Ice dance'} scoring is not supported yet — switch to
        Singles for compliance and score forecast.
      </p>
    {/if}

    <div class="context-row">
      <label>
        <span class="label-field">Discipline</span>
        <select class="ui-select" value={doc.discipline} onchange={onDiscipline}>
          <option value="singles">Singles</option>
          <option
            value="pairs"
            disabled={doc.discipline !== 'pairs'}
            title="Pairs scoring not yet supported"
          >
            Pairs (coming soon)
          </option>
          <option
            value="ice_dance"
            disabled={doc.discipline !== 'ice_dance'}
            title="Ice dance scoring not yet supported"
          >
            Ice dance (coming soon)
          </option>
        </select>
      </label>

      <label>
        <span class="label-field">Gender</span>
        {#if genderLocked}
          <p class="readonly-value data">mixed</p>
        {:else}
          <select class="ui-select" value={programGender} onchange={onGender}>
            {#each genderOptions as g}
              <option value={g}>{g}</option>
            {/each}
          </select>
        {/if}
      </label>

      <label>
        <span class="label-field">Season</span>
        <select class="ui-select season-select" value={ctx.season} onchange={onSeason}>
          {#each COMPETITION_SEASON_OPTIONS as opt (opt.value)}
            <option value={opt.value}>{opt.label}</option>
          {/each}
          {#if ctx.season && !COMPETITION_SEASON_OPTIONS.some((o) => o.value === ctx.season)}
            <option value={ctx.season}>{ctx.season}</option>
          {/if}
        </select>
      </label>
    </div>

    <div class="label-section">Requirements profile</div>

    <label>
      <span class="label-field">Resolution</span>
      <select class="ui-select" value={mode} onchange={onRulesetMode}>
        <option value="auto">Auto (from skater level + context above)</option>
        <option value="manual">Manual profile pick</option>
      </select>
    </label>

    {#if mode === 'manual'}
      <label class="wide">
        <span class="label-field">Profile ({doc.discipline})</span>
        <select class="ui-select" value={doc.ruleset?.id ?? ''} onchange={onManualRuleset}>
          <option value="">—</option>
          {#each profileIds as id}
            <option value={id}>{id}</option>
          {/each}
        </select>
      </label>
    {:else}
      <p class="resolved data">
        Derived: <code>{status.resolvedId ?? '—'}</code>
        {#if status.matchCount === 0}
          <span class="warn"> · no matching profile in registry</span>
        {:else if status.matchCount > 1}
          <span class="hint"> · {status.matchCount} matches; best fit chosen</span>
        {/if}
      </p>
    {/if}

    {#if !status.profileFound && status.resolvedId}
      <p class="warn-block">
        Profile <code>{status.resolvedId}</code> is not registered — compliance checks will fail until a
        matching file is added to <code>data/profiles/</code> and <code>manifest.json</code>.
      </p>
    {/if}

    <p class="config-note">
      Auto mode re-resolves when skater level, segment, gender, or season changes. Manual profile list is
      filtered by discipline.
    </p>
  </div>
{:else}
  <p class="empty">Open or create a program to edit competition settings.</p>
{/if}

<style>
  .program-settings {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 8px 12px 12px;
    overflow: auto;
    min-height: 0;
    min-width: 0;
  }
  .lead {
    margin: 0;
    font-size: 10px;
    color: var(--edge);
    line-height: 1.4;
  }
  .segment-row {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .field-tag {
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--edge);
    margin-right: 4px;
  }
  .seg-btn {
    padding: 4px 10px;
    font-size: 10px;
    font-weight: 500;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 3px;
    color: var(--ink);
    cursor: pointer;
    font-family: inherit;
  }
  .seg-btn.active {
    border-color: var(--accent);
    background: rgba(118, 159, 205, 0.22);
  }
  .seg-btn.unavailable {
    opacity: 0.35;
    cursor: not-allowed;
    text-decoration: line-through;
    text-decoration-color: rgba(120, 130, 140, 0.55);
  }
  .context-row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .season-select {
    min-width: 0;
    width: 100%;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 10px;
    color: var(--edge);
    min-width: 0;
  }
  label.wide {
    grid-column: 1 / -1;
  }
  label span {
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  label :global(select.ui-select) {
    width: 100%;
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
  }
  .readonly-value {
    margin: 0;
    padding: 5px 7px;
    border: 1px solid rgba(185, 215, 234, 0.35);
    background: rgba(255, 255, 255, 0.2);
    border-radius: 3px;
    font-size: 11px;
    color: var(--ink);
  }
  .context-row input.data {
    padding: 5px 7px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 3px;
    font-size: 11px;
    font-family: inherit;
  }
  .config-section {
    margin-top: 6px;
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
    border-top: 1px solid rgba(185, 215, 234, 0.35);
    padding-top: 8px;
  }
  .resolved {
    margin: 0;
    font-size: 10px;
    color: var(--ink);
    overflow-wrap: anywhere;
  }
  .resolved code,
  .warn-block code {
    font-size: 9px;
  }
  .warn {
    color: var(--accent-coral, #cc584a);
  }
  .warn-block {
    margin: 0;
    padding: 8px;
    font-size: 10px;
    line-height: 1.35;
    color: var(--accent-coral, #cc584a);
    border: 1px solid rgba(204, 88, 74, 0.45);
    border-radius: 3px;
    background: rgba(204, 88, 74, 0.06);
  }
  .hint {
    color: var(--edge);
  }
  .config-note {
    margin: 0;
    font-size: 9px;
    color: var(--edge);
    line-height: 1.35;
  }
  .empty {
    padding: 12px;
    font-size: 10px;
    color: var(--edge);
  }
</style>
