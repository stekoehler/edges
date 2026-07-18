<script lang="ts">
  import { program, updateProgramContext } from '../../store'
  import { listRequirementsProfileIds } from '../../data/registry'
  import {
    DEFAULT_COMPETITION_SEASON,
    PROGRAM_CATEGORY_OPTIONS,
    PROGRAM_GENDER_OPTIONS,
    programContextStatus,
    readProgramContext,
    rulesetModeForDocument,
    segmentLabel,
    type CompetitionGender,
  } from '../../studio/rulesetResolver'
  import type { ProgramDocument, ProgramSegment, RulesetMode } from '../../types'

  let doc = $state<ProgramDocument | null>(null)

  program.subscribe((v) => {
    doc = v
  })

  const ctx = $derived(doc ? readProgramContext(doc) : null)
  const status = $derived(doc ? programContextStatus(doc) : null)
  const mode = $derived(doc ? rulesetModeForDocument(doc) : 'auto')
  const profileIds = listRequirementsProfileIds()

  function patch(partial: Parameters<typeof updateProgramContext>[0]) {
    updateProgramContext(partial)
  }

  function onSegmentSelect(segment: ProgramSegment) {
    patch({ segment })
  }

  function onDiscipline(e: Event) {
    const discipline = (e.target as HTMLSelectElement).value
    patch({ discipline })
  }

  function onCategory(e: Event) {
    patch({ category: (e.target as HTMLSelectElement).value })
  }

  function onGender(e: Event) {
    patch({ gender: (e.target as HTMLSelectElement).value as CompetitionGender })
  }

  function onSeason(e: Event) {
    patch({
      season: (e.target as HTMLInputElement).value.trim() || DEFAULT_COMPETITION_SEASON,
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
      Competition context for this program. <strong>Short / Free</strong> is in the top bar; these fields
      drive compliance and duration defaults.
    </p>

    <div class="segment-row" aria-label="Program segment">
      <span class="field-tag">Segment</span>
      {#each ['short', 'free'] as seg (seg)}
        <button
          type="button"
          class="seg-btn"
          class:active={ctx.segment === seg}
          onclick={() => onSegmentSelect(seg as ProgramSegment)}
        >
          {segmentLabel(seg as ProgramSegment)}
        </button>
      {/each}
    </div>

    <div class="field-grid">
      <label>
        <span>Discipline</span>
        <select class="ui-select" value={doc.discipline} onchange={onDiscipline}>
          <option value="singles">Singles</option>
          <option value="pairs">Pairs</option>
          <option value="ice_dance">Ice dance</option>
        </select>
      </label>

      <label>
        <span>Category</span>
        <select class="ui-select" value={ctx.category} onchange={onCategory}>
          {#each PROGRAM_CATEGORY_OPTIONS as c}
            <option value={c}>{c}</option>
          {/each}
        </select>
      </label>

      <label>
        <span>Gender</span>
        <select class="ui-select" value={ctx.gender} onchange={onGender}>
          {#each PROGRAM_GENDER_OPTIONS as g}
            <option value={g}>{g}</option>
          {/each}
        </select>
      </label>

      <label>
        <span>Season</span>
        <input class="data" value={ctx.season} onchange={onSeason} placeholder={DEFAULT_COMPETITION_SEASON} />
      </label>
    </div>

    <div class="config-section">Requirements profile</div>

    <label>
      <span>Resolution</span>
      <select class="ui-select" value={mode} onchange={onRulesetMode}>
        <option value="auto">Auto (from context above)</option>
        <option value="manual">Manual profile pick</option>
      </select>
    </label>

    {#if mode === 'manual'}
      <label class="wide">
        <span>Profile</span>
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
      Auto mode re-resolves when segment, category, or season changes. Manual mode pins a specific profile
      id (advanced / preview rulesets).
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
  .field-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 10px;
    color: var(--edge);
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
  .field-grid input.data {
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
