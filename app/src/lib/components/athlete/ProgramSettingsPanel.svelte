<script lang="ts">
  import {
    applyCustomProfileToProgram,
    clearCustomProfileOnProgram,
    customProfileRuleCount,
    listCustomProfileTemplates,
  } from '../../compliance/customProfiles'
  import ConfirmDialog from '../studio/ConfirmDialog.svelte'
  import ProgramNotesField from './ProgramNotesField.svelte'
  import { openSettings } from '../../studio/settingsShell'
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
  import '../contextForm.css'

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

  const OVERLAY_AXIS_CONFIRM =
    'This program has a custom profile attached. Changing competition context may make it incompatible with the new ISU base profile. Continue?'

  let axisConfirmOpen = $state(false)
  let pendingContextPatch = $state<Parameters<typeof updateProgramContext>[0] | null>(null)
  let templateTick = $state(0)
  const customTemplates = $derived.by(() => {
    templateTick
    return listCustomProfileTemplates()
  })
  const attachedOverlay = $derived(doc?.ruleset?.overlay ?? null)
  const customProfileSelectValue = $derived(attachedOverlay?.id ?? '')

  function refreshTemplates() {
    templateTick++
  }

  function patchWithOverlayGuard(partial: Parameters<typeof updateProgramContext>[0]) {
    if (doc?.ruleset?.overlay) {
      pendingContextPatch = partial
      axisConfirmOpen = true
      return
    }
    patch(partial)
  }

  function cancelAxisChange() {
    axisConfirmOpen = false
    pendingContextPatch = null
  }

  function confirmAxisChange() {
    if (pendingContextPatch) patch(pendingContextPatch)
    pendingContextPatch = null
    axisConfirmOpen = false
  }

  function patch(partial: Parameters<typeof updateProgramContext>[0]) {
    updateProgramContext(partial)
  }

  function onCustomProfile(e: Event) {
    const id = (e.target as HTMLSelectElement).value
    if (!id) {
      clearCustomProfileOnProgram()
      return
    }
    const template = customTemplates.find((t) => t.id === id)
    if (template) applyCustomProfileToProgram(template)
    refreshTemplates()
  }

  function onSegmentSelect(segment: ProgramSegment) {
    if (segment === 'short' && !shortEnabled) return
    patchWithOverlayGuard({ segment })
  }

  function onDiscipline(e: Event) {
    const discipline = (e.target as HTMLSelectElement).value
    if (UNSUPPORTED_DISCIPLINES.has(discipline) && discipline !== doc?.discipline) return
    patchWithOverlayGuard({ discipline })
  }

  function onGender(e: Event) {
    patchWithOverlayGuard({ gender: (e.target as HTMLSelectElement).value as ProgramGender })
  }

  function onSeason(e: Event) {
    patchWithOverlayGuard({
      season: (e.target as HTMLSelectElement).value || DEFAULT_COMPETITION_SEASON,
      syncDuration: false,
    })
  }

  function onRulesetMode(e: Event) {
    const rulesetMode = (e.target as HTMLSelectElement).value as RulesetMode
    patchWithOverlayGuard({ rulesetMode })
  }

  function onManualRuleset(e: Event) {
    patchWithOverlayGuard({ rulesetMode: 'manual', rulesetId: (e.target as HTMLSelectElement).value })
  }
</script>

{#if doc && ctx && status}
  <div class="context-form-stack program-settings">
    <p class="lead">
      Competition context for this program. <strong>Short / Free</strong> is in the top bar; requirements
      category follows skater level on the Athlete tab.
    </p>

    <div class="segment-row">
      <span class="context-field-label--caps">Segment</span>
      <div class="design-segment-control" role="group" aria-label="Program segment">
        {#each ['short', 'free'] as seg (seg)}
          {@const segDisabled = seg === 'short' && !shortEnabled}
          <button
            type="button"
            class="design-segment-btn"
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
    </div>

    {#if unsupportedDiscipline}
      <p class="warn-block">
        {doc.discipline === 'pairs' ? 'Pairs' : 'Ice dance'} scoring is not supported yet — switch to
        Singles for compliance and score forecast.
      </p>
    {/if}

    <div class="context-form-grid context-form-grid--cols-3">
      <label class="context-field">
        <span class="context-field-label--caps">Discipline</span>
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

      <label class="context-field">
        <span class="context-field-label--caps">Gender</span>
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

      <label class="context-field">
        <span class="context-field-label--caps">Season</span>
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

    <div class="context-section-label">Requirements profile</div>

    <label class="context-field">
      <span class="context-field-label--caps">Resolution</span>
      <select class="ui-select" value={mode} onchange={onRulesetMode}>
        <option value="auto">Auto (from skater level + context above)</option>
        <option value="manual">Manual profile pick</option>
      </select>
    </label>

    {#if mode === 'manual'}
      <label class="context-field context-field--wide">
        <span class="context-field-label--caps">Profile ({doc.discipline})</span>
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

    <label class="context-field context-field--wide">
      <span class="context-field-label--caps">Custom profile</span>
      <select class="ui-select" value={customProfileSelectValue} onchange={onCustomProfile}>
        <option value="">None</option>
        {#each customTemplates as t (t.id)}
          <option value={t.id}>{t.label}</option>
        {/each}
        {#if attachedOverlay && !customTemplates.some((t) => t.id === attachedOverlay.id)}
          <option value={attachedOverlay.id}>{attachedOverlay.label} (on program)</option>
        {/if}
      </select>
    </label>
    {#if attachedOverlay}
      <p class="config-note">
        <strong>{attachedOverlay.label}</strong> — {customProfileRuleCount(attachedOverlay)} rule{customProfileRuleCount(attachedOverlay) === 1 ? '' : 's'}.
        <button type="button" class="inline-link" onclick={() => openSettings('compliance')}>Edit in Settings</button>
      </p>
    {/if}

    <p class="config-note">
      Auto mode re-resolves when skater level, segment, gender, or season changes. Manual profile list is
      filtered by discipline.
    </p>

    <div class="context-section-label">Program notes</div>
    <ProgramNotesField />
  </div>
{:else}
  <p class="empty">Open or create a program to edit competition settings.</p>
{/if}

<ConfirmDialog
  open={axisConfirmOpen}
  title="Change competition context?"
  message={OVERLAY_AXIS_CONFIRM}
  confirmLabel="Continue"
  cancelLabel="Cancel"
  onConfirm={confirmAxisChange}
  onCancel={cancelAxisChange}
/>

<style>
  .program-settings {
    overflow: auto;
    min-height: 0;
    min-width: 0;
  }
  .lead {
    margin: 0;
    font-size: var(--type-sm);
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
    font-size: var(--type-caption);
    font-weight: 500;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--edge);
    margin-right: 4px;
  }
  .seg-btn.unavailable,
  .design-segment-btn.unavailable {
    opacity: 0.35;
    cursor: not-allowed;
    text-decoration: line-through;
    text-decoration-color: var(--text-decoration-muted);
  }
  .season-select {
    min-width: 0;
    width: 100%;
  }
  .readonly-value {
    margin: 0;
    padding: 5px 7px;
    border: 1px solid var(--border-frost-subtle);
    background: var(--surface-pane-faint);
    border-radius: var(--control-radius);
    font-size: var(--type-md);
    color: var(--ink);
  }
  .resolved {
    margin: 0;
    font-size: var(--type-sm);
    color: var(--ink);
    overflow-wrap: anywhere;
  }
  .resolved code,
  .warn-block code {
    font-size: var(--type-caption);
  }
  .warn {
    color: var(--warn);
  }
  .warn-block {
    margin: 0;
    padding: 8px;
    font-size: var(--type-sm);
    line-height: 1.35;
    color: var(--warn);
    border: 1px solid var(--border-warn-subtle);
    border-radius: var(--control-radius);
    background: var(--surface-warn);
  }
  .hint {
    color: var(--edge);
  }
  .config-note {
    margin: 0;
    font-size: var(--type-caption);
    color: var(--edge);
    line-height: 1.35;
  }
  .inline-link {
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    font-size: inherit;
    color: var(--accent-coral);
    text-decoration: underline;
    cursor: pointer;
  }
  .empty {
    padding: 12px;
    font-size: var(--type-sm);
    color: var(--edge);
  }
</style>
