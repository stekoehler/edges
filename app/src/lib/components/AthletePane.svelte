<script lang="ts">
  import {
    athleteProfile,
    designSpeedDiffersFromAthlete,
    ensureAthleteProfile,
    importAthleteProfile,
    program,
    recaptureProgramDesignInputs,
    resolveDocumentDesignSpeedMps,
    setAthleteProfile,
    syncProgramIceCoverage,
    updateElement,
  } from '../store'
  import {
    MAX_ATHLETE_AGE,
    MIN_ATHLETE_AGE,
    normalizeAthleteAge,
    type AthleteProfile,
  } from '../types-athlete'
  import { glideSpeedLabel, resolveGlideSpeedMps } from '../studio/glideSpeed'
  import {
    JUMP_COLUMNS,
    JUMP_ROTATIONS,
    SPIN_LEVELS,
    SPIN_TYPES,
    STEP_LEVELS,
    STEP_SEQ_TYPES,
    jumpCode,
    rosterCellState,
  } from '../studio/rosterGrid'
  import { isJumpCellKnown, resolveJumpCell } from '../studio/jumpRoster'
  import { personalizationAllowed } from '../governance/featureGate'
  import AthleteConsentSection from './athlete/AthleteConsentSection.svelte'
  import AthletePathRosterPanel from './athlete/AthletePathRosterPanel.svelte'
  import RosterEditor from './athlete/RosterEditor.svelte'
  import RosterViewToggle from './athlete/RosterViewToggle.svelte'
  import ProgramSettingsPanel from './athlete/ProgramSettingsPanel.svelte'
  import AthleteLevelPanel from './athlete/AthleteLevelPanel.svelte'
  import DecimalStepper from './design/DecimalStepper.svelte'
  import CollapsibleSection from './studio/CollapsibleSection.svelte'
  import { athletePaneTab } from '../studio/athletePaneShell'

  interface Props {
    selected?: string | null
  }

  let { selected = null }: Props = $props()

  type Tab = 'athlete' | 'program'
  let tab = $state<Tab>('athlete')

  athletePaneTab.subscribe((v) => {
    tab = v
  })

  function selectTab(next: Tab) {
    tab = next
    athletePaneTab.set(next)
  }
  let profile = $state<AthleteProfile | null>(null)
  let doc = $state<import('../types').ProgramDocument | null>(null)
  let fileInput: HTMLInputElement | undefined = $state()
  let rosterView = $state<'known' | 'rates'>('known')

  athleteProfile.subscribe((v) => {
    profile = v
  })
  program.subscribe((v) => {
    doc = v
  })

  function patch(partial: Partial<AthleteProfile>) {
    if (!profile) return
    setAthleteProfile({ ...profile, ...partial })
  }

  function onText(field: keyof AthleteProfile, e: Event) {
    if (['label', 'club'].includes(field) && !identityEditable) return
    patch({ [field]: (e.target as HTMLInputElement).value } as Partial<AthleteProfile>)
  }

  function onAgeChange(value: number) {
    if (!profile || !identityEditable) return
    const age = normalizeAthleteAge(value)
    if (age != null) patch({ age })
  }

  function onAgeClear() {
    if (!profile || !identityEditable) return
    patch({ age: undefined })
  }

  const resolvedGlide = $derived(resolveGlideSpeedMps(profile))
  const programGlideMps = $derived(resolveDocumentDesignSpeedMps(doc))
  const designSpeedMismatch = $derived(designSpeedDiffersFromAthlete(doc, profile))
  const identityEditable = $derived(personalizationAllowed('ATHLETE_IDENTITY', profile))
  const rosterPersonalized = $derived(personalizationAllowed('ROSTER_SUCCESS_RATES', profile))

  const rosterKnownBadge = $derived.by(() => {
    const p = profile
    if (!p) return '0/0'
    const jumpTotal = JUMP_ROTATIONS.length * JUMP_COLUMNS.length
    let jumpActive = 0
    for (const rot of JUMP_ROTATIONS) {
      for (const col of JUMP_COLUMNS) {
        const resolution = resolveJumpCell(p.roster.jumps, jumpCode(rot, col.type))
        if (isJumpCellKnown(resolution)) jumpActive++
      }
    }
    const spinTotal = SPIN_TYPES.length * SPIN_LEVELS.length
    const spinActive = p.roster.spins.filter(
      (e) => rosterCellState(p.roster.spins, e.code) === 'active',
    ).length
    const stepTotal = STEP_SEQ_TYPES.length * STEP_LEVELS.length
    const stepActive = p.roster.steps.filter(
      (e) => rosterCellState(p.roster.steps, e.code) === 'active',
    ).length
    const active = jumpActive + spinActive + stepActive
    const total = jumpTotal + spinTotal + stepTotal
    return `${active}/${total}`
  })

  function applyCode(code: string) {
    if (selected) updateElement(selected, { code })
  }

  async function loadDemo() {
    await ensureAthleteProfile()
  }

  function triggerImport() {
    fileInput?.click()
  }

  async function onFilePick(e: Event) {
    const input = e.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const data = JSON.parse(text) as AthleteProfile
      importAthleteProfile(data, { attestConsent: false })
    } catch {
      /* ignore */
    }
    input.value = ''
  }

  function onRecaptureDesignSpeed() {
    recaptureProgramDesignInputs()
    syncProgramIceCoverage()
  }

  function patchPlanning(planning: AthleteProfile['planning']) {
    if (!profile) return
    setAthleteProfile({ ...profile, planning })
  }
</script>

<div class="athlete-pane pane-fill">
  <div class="tabs material-shell-chrome" data-surface="chrome">
    <button type="button" class:active={tab === 'athlete'} onclick={() => selectTab('athlete')}>Athlete</button>
    <button type="button" class:active={tab === 'program'} onclick={() => selectTab('program')}>Program</button>
  </div>

  {#if profile}
    {#if tab === 'athlete'}
      <div class="athlete-scroll">
        <AthleteConsentSection />

        <div class="profile" class:identity-locked={!identityEditable}>
          {#if !identityEditable}
            <p class="identity-gate">
              Name, age, and association are locked until personalization consent is granted above.
            </p>
          {/if}
          <label>
            <span>Name</span>
            <input value={profile.label} disabled={!identityEditable} oninput={(e) => onText('label', e)} />
          </label>
          <label class="age-field">
            <span>Age</span>
            <DecimalStepper
              value={profile.age ?? null}
              min={MIN_ATHLETE_AGE}
              max={MAX_ATHLETE_AGE}
              step={1}
              format={(n) => String(Math.round(n))}
              readonly={!identityEditable}
              editable
              ariaLabel="Age"
              title={`Age ${MIN_ATHLETE_AGE}–${MAX_ATHLETE_AGE}`}
              onChange={onAgeChange}
              onManualChange={onAgeChange}
              onClear={onAgeClear}
            />
          </label>
          <label>
            <span>Club</span>
            <input value={profile.club ?? ''} disabled={!identityEditable} oninput={(e) => onText('club', e)} />
          </label>
          <AthleteLevelPanel
            {profile}
            programSegment={doc?.segment}
            disabled={!identityEditable}
            onpatch={(partial) => patch(partial)}
          />
        </div>

        {#if designSpeedMismatch}
          <div class="design-speed-notice" role="status">
            <p>
              This program was timed at <strong>{glideSpeedLabel(programGlideMps)}</strong>. Your athlete
              profile is now <strong>{glideSpeedLabel(resolvedGlide)}</strong> — path estimates and ice
              coverage still use the program value until you update it.
            </p>
            <button type="button" class="btn-secondary design-speed-recapture" onclick={onRecaptureDesignSpeed}>
              Use athlete speed ({glideSpeedLabel(resolvedGlide)})
            </button>
          </div>
        {/if}

        <AthletePathRosterPanel
          {profile}
          {programGlideMps}
          {designSpeedMismatch}
          onpatch={patchPlanning}
        />

        <CollapsibleSection title="Known elements" badge={rosterKnownBadge} expanded={true}>
          {#snippet headerActions()}
            {#if rosterPersonalized}
              <RosterViewToggle bind:value={rosterView} />
            {/if}
          {/snippet}
          <RosterEditor {profile} {selected} {rosterView} onapply={applyCode} />
          <p class="hint">
            Known view: click toggles repertoire · right-click known cell for success rate · double-click to
            apply to selected element. Rates view: edit all success rates in the grid.
          </p>
        </CollapsibleSection>
      </div>
    {:else}
      <ProgramSettingsPanel />
    {/if}
  {:else}
    <div class="empty">
      <p>Capture athlete info and known repertoire — or import a profile JSON.</p>
      <div class="load-row">
        <button type="button" class="btn-secondary" onclick={loadDemo}>Load demo roster</button>
        <button type="button" class="btn-secondary" onclick={triggerImport}>Import profile…</button>
        <input bind:this={fileInput} type="file" accept=".json,application/json" class="sr-only" onchange={onFilePick} />
      </div>
    </div>
  {/if}
</div>

<style>
  .athlete-pane {
    overflow: hidden;
    min-width: 0;
  }
  .tabs {
    display: flex;
    border-bottom: 1px solid var(--material-chrome-inset-divider, var(--border-frost-row));
    flex: 0 0 auto;
  }
  .tabs button {
    flex: 1;
    padding: 8px 10px;
    border: none;
    background: transparent;
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.3px;
    color: var(--edge);
    cursor: pointer;
  }
  .tabs button.active {
    color: var(--ink);
    box-shadow: inset 0 -2px 0 var(--accent);
  }
  .profile {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px 10px;
    padding: 12px;
  }
  .profile label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
    min-width: 0;
  }
  .profile label.age-field {
    grid-column: span 1;
  }
  .profile.identity-locked input:disabled,
  .profile.identity-locked select:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .identity-gate {
    grid-column: 1 / -1;
    margin: 0 0 4px;
    padding: 8px 10px;
    font-size: 9px;
    line-height: 1.4;
    color: var(--warn);
    background: var(--surface-warn);
    border: 1px solid var(--border-warn-subtle);
    border-radius: var(--control-radius);
  }
  .design-speed-notice {
    margin: 0 12px 8px;
    padding: 8px 10px;
    font-size: 9px;
    line-height: 1.45;
    color: var(--warn);
    background: var(--surface-warn);
    border: 1px solid var(--border-warn-subtle);
    border-radius: var(--control-radius);
  }
  .design-speed-notice p {
    margin: 0 0 8px;
  }
  .design-speed-notice strong {
    font-weight: 600;
    color: var(--ink);
  }
  .design-speed-recapture {
    font-size: 10px;
    padding: 4px 8px;
  }
  .profile input,
  .profile :global(select.ui-select) {
    width: 100%;
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
    padding: 5px 7px;
    border: 1px solid var(--border-frost);
    background: var(--surface-pane-muted);
    border-radius: var(--control-radius);
    font-size: 11px;
  }
  .athlete-scroll {
    flex: 1;
    min-height: 0;
    min-width: 0;
    overflow-x: hidden;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
  }
  .athlete-scroll :global(.collapse-section) {
    flex: 0 0 auto;
    background: var(--surface-glass-faint);
  }
  .hint {
    margin: 6px 0 0;
    font-size: 9px;
    line-height: 1.4;
    color: var(--edge);
  }
  .empty {
    padding: 16px 12px;
    font-size: 10px;
    color: var(--edge);
    line-height: 1.45;
  }
  .load-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    border: 0;
  }
</style>
