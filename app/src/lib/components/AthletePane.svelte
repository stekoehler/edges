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
    setPaneLayoutMode,
    setStudioConfig,
    studioConfig,
    studioTheme,
    syncProgramIceCoverage,
    type StudioConfig,
    updateElement,
  } from '../store'
  import {
    MAX_ATHLETE_AGE,
    MIN_ATHLETE_AGE,
    normalizeAthleteAge,
    AGE_GROUP_OPTIONS,
    type AthleteProfile,
    type GlideSpeedPreset,
  } from '../types-athlete'
  import {
    GLIDE_SPEED_BY_AGE_GROUP,
    autoGlideSpeedHint,
    glideSpeedLabel,
    resolveGlideSpeedMps,
  } from '../studio/glideSpeed'
  import { formatDecimal } from '../studio/formatNumber'
  import { resolveDefaultSuccessRate } from '../studio/rosterSuccess'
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
  import {
    consentAttestation,
    CONSENT_UNLOCK_HINT,
    grantConsent,
    hasPersonalizationConsent,
    revokeConsent,
  } from '../governance/consent'
  import { personalizationAllowed } from '../governance/featureGate'
  import RosterEditor from './athlete/RosterEditor.svelte'
  import RosterViewToggle from './athlete/RosterViewToggle.svelte'
  import ProgramSettingsPanel from './athlete/ProgramSettingsPanel.svelte'
  import AthleteLevelPanel from './athlete/AthleteLevelPanel.svelte'
  import DecimalStepper from './design/DecimalStepper.svelte'
  import CollapsibleSection from './studio/CollapsibleSection.svelte'
  import ThemeAppearanceSection from './studio/ThemeAppearanceSection.svelte'
  import { studioThemeIsCustom } from '../studio/studioTheme'

  const DATA_SOURCE_OPTIONS = [
    { id: 'coach-manual', label: 'Coach (manual entry)' },
    { id: 'protocol:DM2026', label: 'Protocol import' },
    { id: 'deu-s.de', label: 'DEU-S registry' },
  ] as const

  interface Props {
    selected?: string | null
  }

  let { selected = null }: Props = $props()

  type Tab = 'athlete' | 'program' | 'config'
  let tab = $state<Tab>('athlete')
  let profile = $state<AthleteProfile | null>(null)
  let doc = $state<import('../types').ProgramDocument | null>(null)
  let studioPrefs = $state<StudioConfig>({
    blockPathTimeOverlap: false,
    showIceCoverageHeatmap: false,
    snapToBeat: false,
    showBeatGrid: false,
    paneLayoutMode: 'docked',
    floatPanesManual: false,
    dockPanesManual: false,
  })
  let fileInput: HTMLInputElement | undefined = $state()
  let statusMsg = $state('')
  let importAttestConsent = $state(false)
  let consentChecked = $state(false)
  let appearanceCustom = $state(false)

  athleteProfile.subscribe((v) => {
    profile = v
  })
  program.subscribe((v) => {
    doc = v
  })
  studioConfig.subscribe((v) => {
    studioPrefs = v
  })
  studioTheme.subscribe(() => {
    appearanceCustom = studioThemeIsCustom()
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

  function onGlidePreset(e: Event) {
    if (!profile) return
    const preset = (e.target as HTMLSelectElement).value as GlideSpeedPreset
    const planning = { ...profile.planning, glideSpeedPreset: preset }
    if (preset !== 'custom') {
      delete planning.glideSpeedMps
    } else if (planning.glideSpeedMps == null) {
      planning.glideSpeedMps = resolveGlideSpeedMps(profile)
    }
    setAthleteProfile({ ...profile, planning })
  }

  function onGlideCustomChange(value: number) {
    if (!profile) return
    const mps = Math.min(8, Math.max(1, Math.round(value * 10) / 10))
    setAthleteProfile({
      ...profile,
      planning: {
        ...profile.planning,
        glideSpeedPreset: 'custom',
        glideSpeedMps: mps,
      },
    })
  }

  const glidePreset = $derived(profile?.planning?.glideSpeedPreset ?? 'auto')
  const resolvedGlide = $derived(resolveGlideSpeedMps(profile))
  const programGlideMps = $derived(resolveDocumentDesignSpeedMps(doc))
  const designSpeedMismatch = $derived(designSpeedDiffersFromAthlete(doc, profile))
  const defaultSuccessPct = $derived(Math.round(resolveDefaultSuccessRate(profile?.planning) * 100))
  const consentGranted = $derived(hasPersonalizationConsent(profile))
  const attestation = $derived(consentAttestation(profile))
  const identityEditable = $derived(personalizationAllowed('ATHLETE_IDENTITY', profile))
  const rosterPersonalized = $derived(personalizationAllowed('ROSTER_SUCCESS_RATES', profile))
  const stretchFloorsActive = $derived(personalizationAllowed('STRETCH_FLOORS', profile))
  let rosterView = $state<'known' | 'rates'>('known')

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

  function onGrantConsent() {
    if (!profile || !consentChecked) return
    setAthleteProfile(grantConsent(profile))
    consentChecked = false
    statusMsg = 'Consent attested and logged'
  }

  function onRevokeConsent() {
    if (!profile) return
    setAthleteProfile(revokeConsent(profile))
    statusMsg = 'Personalization consent revoked'
  }

  function onDefaultSuccessRateChange(value: number) {
    if (!profile || !rosterPersonalized) return
    const planning = { ...profile.planning }
    if (!Number.isFinite(value) || value <= 0) {
      delete planning.defaultSuccessRate
    } else {
      planning.defaultSuccessRate = Math.max(0.05, Math.min(1, value / 100))
    }
    setAthleteProfile({ ...profile, planning })
  }

  function onMinStretchChange(value: number) {
    if (!profile || !stretchFloorsActive) return
    setAthleteProfile({
      ...profile,
      planning: {
        ...profile.planning,
        minStretchIndex: Math.max(0, Math.round(value)),
      },
    })
  }

  function onMinZonePctChange(value: number) {
    if (!profile || !stretchFloorsActive) return
    setAthleteProfile({
      ...profile,
      planning: {
        ...profile.planning,
        minZoneFraction: Math.max(0, Math.min(50, Math.round(value))) / 100,
      },
    })
  }

  function applyCode(code: string) {
    if (selected) updateElement(selected, { code })
  }

  async function loadDemo() {
    await ensureAthleteProfile()
    statusMsg = 'Demo profile loaded'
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
      importAthleteProfile(data, { attestConsent: importAttestConsent })
      statusMsg = importAttestConsent
        ? `Loaded ${file.name} (consent attested)`
        : `Loaded ${file.name} (personalization gated until consent)`
      importAttestConsent = false
    } catch {
      statusMsg = 'Could not read profile file'
    }
    input.value = ''
  }

  function onRecaptureDesignSpeed() {
    recaptureProgramDesignInputs()
    syncProgramIceCoverage()
    statusMsg = `Program glide speed set to ${glideSpeedLabel(resolvedGlide)}`
  }
</script>

<div class="athlete-pane pane-fill">
  <div class="tabs material-shell-chrome" data-surface="chrome">
    <button type="button" class:active={tab === 'athlete'} onclick={() => (tab = 'athlete')}>Athlete</button>
    <button type="button" class:active={tab === 'program'} onclick={() => (tab = 'program')}>Program</button>
    <button type="button" class:active={tab === 'config'} onclick={() => (tab = 'config')}>Config</button>
  </div>

  {#if profile}
    {#if tab === 'athlete'}
      <div class="athlete-scroll">
        <div class="profile" class:identity-locked={!identityEditable}>
          {#if !identityEditable}
            <p class="identity-gate">
              Name, age, and association are locked. {CONSENT_UNLOCK_HINT}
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
    {:else if tab === 'program'}
      <ProgramSettingsPanel />
    {:else}
      <div class="config-scroll">
        <div class="config">
        <div class="label-section">Personalization consent</div>
        {#if consentGranted && attestation}
          <p class="consent-status granted">Personalization unlocked for {profile.label}</p>
          <p class="consent-log">{attestation.statement}</p>
          <p class="consent-log data">
            Attested {new Date(attestation.timestampUtc).toLocaleString()} · {attestation.attestedBy}
          </p>
          <button type="button" class="btn-secondary btn-secondary--warn" onclick={onRevokeConsent}>Revoke consent</button>
        {:else}
          <p class="consent-status">
            Program construction, design, and PCS work without consent. To unlock identity, repertoire,
            land-rates, and optimizer: {CONSENT_UNLOCK_HINT}
          </p>
          <label class="toggle-row consent-row">
            <span class="switch">
              <input type="checkbox" bind:checked={consentChecked} />
              <span class="switch-track"></span>
            </span>
            <span class="toggle-label">
              I confirm documented consent to use {profile.label}'s data for personalization
            </span>
          </label>
          <button type="button" class="consent-grant btn-affirm" disabled={!consentChecked} onclick={onGrantConsent}>
            Log consent attestation
          </button>
        {/if}
        <div class="label-section">Path & roster</div>
        <label class="glide-speed-field">
          <span>Glide speed (path estimates)</span>
          <div class="glide-speed-row">
            <select class="ui-select" value={glidePreset} onchange={onGlidePreset}>
              <option value="auto">Auto ({autoGlideSpeedHint(profile)})</option>
              {#each AGE_GROUP_OPTIONS as g}
                <option value={g}>{g} · {glideSpeedLabel(GLIDE_SPEED_BY_AGE_GROUP[g])}</option>
              {/each}
              <option value="custom">Custom</option>
            </select>
            {#if glidePreset === 'custom'}
              <DecimalStepper
                value={profile.planning?.glideSpeedMps ?? resolvedGlide}
                min={1}
                max={8}
                step={0.1}
                format={(n) => formatDecimal(n, 1)}
                editable
                ariaLabel="Custom glide speed"
                title="Glide speed in m/s (0.1 steps)"
                onChange={onGlideCustomChange}
                onManualChange={onGlideCustomChange}
              />
            {/if}
          </div>
        </label>
        <p class="config-note glide-note">
          {#if designSpeedMismatch}
            Open program uses {glideSpeedLabel(programGlideMps)} for path timing — profile is
            {glideSpeedLabel(resolvedGlide)}. Recapture on Athlete tab when you want the program to match.
          {:else}
            Used for path distance → glide-time hints on the rink. Senior default is 5.5 m/s; younger
            skaters use slower presets. New programs capture this speed on the document at creation.
          {/if}
        </p>
        <label class="success-rate-field" class:locked={!rosterPersonalized}>
          <span>Default success rate (new skills, %)</span>
          <DecimalStepper
            value={defaultSuccessPct}
            min={5}
            max={100}
            step={1}
            format={(n) => String(Math.round(n))}
            editable
            readonly={!rosterPersonalized}
            ariaLabel="Default success rate percent"
            onChange={onDefaultSuccessRateChange}
            onManualChange={onDefaultSuccessRateChange}
          />
        </label>
        <p class="config-note">
          {#if rosterPersonalized}
            Applied when you click a cell to mark it known. Right-click a known cell to override per skill.
          {:else}
            Locked until consent is attested on Config → Personalization consent.
          {/if}
        </p>
        <div class="label-section">Studio timeline</div>
        <label class="toggle-row">
          <span class="switch">
            <input
              type="checkbox"
              checked={studioPrefs.blockPathTimeOverlap}
              onchange={(e) =>
                setStudioConfig({ blockPathTimeOverlap: (e.target as HTMLInputElement).checked })}
            />
            <span class="switch-track"></span>
          </span>
          <span class="toggle-label">Block moves into path glide time</span>
        </label>
        <p class="config-note toggle-note">
          When off, overlapping a glide path or another element shows a gentle warning. When on,
          timeline drags that cut into path time are rejected.
        </p>
        <div class="label-section">Studio layout</div>
        <label class="toggle-row">
          <span class="switch">
            <input
              type="checkbox"
              checked={studioPrefs.paneLayoutMode === 'floating'}
              onchange={(e) => {
                const floating = (e.target as HTMLInputElement).checked
                if (floating) setPaneLayoutMode('floating')
                else setPaneLayoutMode('docked')
              }}
            />
            <span class="switch-track"></span>
          </span>
          <span class="toggle-label">Float panes</span>
        </label>
        <p class="config-note toggle-note">
          Drag pane borders to resize. Use ▼ in pane headers to collapse. Below 960px studio width,
          panes auto-float unless you enable this switch.
        </p>
        <div class="label-section">Ice coverage</div>
        <label class="toggle-row">
          <span class="switch">
            <input
              type="checkbox"
              checked={studioPrefs.showIceCoverageHeatmap}
              onchange={(e) =>
                setStudioConfig({ showIceCoverageHeatmap: (e.target as HTMLInputElement).checked })}
            />
            <span class="switch-track"></span>
          </span>
          <span class="toggle-label">Show coverage heatmap on rink</span>
        </label>
        <p class="config-note toggle-note">
          Teal dwell overlay from drawn paths (1.5 m blade corridor).
        </p>
        <div class="stretch-floor-row" class:locked={!stretchFloorsActive}>
          <label class="mini-field">
            <span>Min stretch (0 = off)</span>
            <DecimalStepper
              value={profile.planning?.minStretchIndex ?? 0}
              min={0}
              max={100}
              step={1}
              format={(n) => String(Math.round(n))}
              editable
              readonly={!stretchFloorsActive}
              ariaLabel="Minimum stretch index"
              onChange={onMinStretchChange}
              onManualChange={onMinStretchChange}
            />
          </label>
          <label class="mini-field">
            <span>Min zone % (0 = off)</span>
            <DecimalStepper
              value={Math.round((profile.planning?.minZoneFraction ?? 0) * 100)}
              min={0}
              max={50}
              step={1}
              format={(n) => String(Math.round(n))}
              editable
              readonly={!stretchFloorsActive}
              ariaLabel="Minimum zone percent"
              onChange={onMinZonePctChange}
              onManualChange={onMinZonePctChange}
            />
          </label>
        </div>
        <p class="config-note">
          {#if stretchFloorsActive}
            Flags programs below stretch floors in the PCS tab. Optimizer placement search is v3b.
          {:else}
            Stretch floors are locked until consent is attested on Config → Personalization consent.
          {/if}
        </p>
        <label>
          <span class="label-field">Data source</span>
          <select
            class="ui-select"
            value={profile.provenance?.primarySource ?? 'coach-manual'}
            onchange={(e) =>
              setAthleteProfile({
                ...profile!,
                provenance: {
                  ...profile!.provenance,
                  primarySource: (e.target as HTMLSelectElement).value,
                },
              })}
          >
            {#each DATA_SOURCE_OPTIONS as opt (opt.id)}
              <option value={opt.id}>{opt.label}</option>
            {/each}
            {#if profile.provenance?.primarySource && !DATA_SOURCE_OPTIONS.some((o) => o.id === profile!.provenance?.primarySource)}
              <option value={profile.provenance.primarySource}>{profile.provenance.primarySource}</option>
            {/if}
          </select>
        </label>
        <label class="toggle-row import-consent">
          <span class="switch">
            <input type="checkbox" bind:checked={importAttestConsent} />
            <span class="switch-track"></span>
          </span>
          <span class="toggle-label">Attest consent when importing profile (otherwise personalization stays gated)</span>
        </label>
        <div class="load-row">
          <button type="button" class="btn-secondary" onclick={loadDemo}>Load demo</button>
          <button type="button" class="btn-secondary" onclick={triggerImport}>Import profile…</button>
          <input bind:this={fileInput} type="file" accept=".json,application/json" class="sr-only" onchange={onFilePick} />
        </div>
        {#if statusMsg}
          <p class="status">{statusMsg}</p>
        {/if}
        <p class="config-note">
          Competition rules live on the Program tab. Personalization (land-rates, optimizer) requires logged
          consent.
        </p>
        </div>
        <CollapsibleSection title="Appearance" badge={appearanceCustom ? 'custom' : ''}>
          <ThemeAppearanceSection />
        </CollapsibleSection>
      </div>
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
    padding: 8px 6px;
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--edge);
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    cursor: pointer;
    position: relative;
    z-index: 1;
  }
  .tabs button.active {
    color: var(--ink);
    border-bottom-color: var(--accent);
  }
  .profile {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    padding: 10px 12px;
    flex: 0 0 auto;
    border-bottom: 1px solid var(--border-frost-divider);
    min-width: 0;
    container-type: inline-size;
  }
  .profile label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
    min-width: 0;
  }
  .profile .age-field :global(.decimal-stepper) {
    width: 100%;
  }
  .profile label.wide {
    grid-column: 1 / -1;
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
  .config label:not(.toggle-row):not(.mini-field) {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
    min-width: 0;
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
  .config-scroll {
    flex: 1;
    min-height: 0;
    min-width: 0;
    overflow-x: hidden;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
  }
  .config {
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 0 0 auto;
    min-width: 0;
  }
  .config-scroll :global(.collapse-section) {
    flex: 0 0 auto;
    background: var(--surface-glass-faint);
  }
  .config input,
  .config :global(select.ui-select) {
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
  .config-note {
    font-size: 9px;
    color: var(--edge);
    line-height: 1.4;
    margin: 4px 0 0;
  }
  .config-section {
    margin-top: 10px;
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .consent-status {
    margin: 0;
    font-size: 10px;
    color: var(--edge);
    line-height: 1.4;
  }
  .consent-status.granted {
    color: var(--status-success-text);
    font-weight: 500;
  }
  .consent-log {
    margin: 4px 0 0;
    font-size: 9px;
    color: var(--ink);
    line-height: 1.35;
  }
  .consent-grant {
    align-self: flex-start;
    padding: 5px 10px;
    font-size: 10px;
    border-radius: var(--control-radius);
    cursor: pointer;
  }
  .consent-grant:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .consent-row {
    margin-top: 8px;
  }
  .locked input {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .import-consent {
    margin-top: 4px;
  }
  .toggle-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 10px;
    font-size: 10px;
    color: var(--ink);
    cursor: pointer;
    margin-top: 4px;
  }
  .toggle-label {
    line-height: 1.3;
  }
  .toggle-note {
    margin-top: -4px;
  }
  .stretch-floor-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .mini-field {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
    min-width: 0;
  }
  .mini-field :global(.decimal-stepper) {
    width: 100%;
  }
  .success-rate-field :global(.decimal-stepper) {
    width: min(50%, 80px);
    max-width: 80px;
  }
  .glide-note {
    grid-column: 1 / -1;
  }
  .glide-speed-row {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
  .glide-speed-row :global(select.ui-select) {
    flex: 1 1 auto;
    min-width: 0;
    height: var(--control-height-input);
    box-sizing: border-box;
    padding: var(--control-padding-y) var(--control-padding-x);
  }
  .glide-speed-field :global(.decimal-stepper) {
    flex: 0 0 76px;
    width: 76px;
  }
  .load-row {
    display: flex;
    gap: 8px;
    flex: 0 0 auto;
  }
  .status {
    font-size: 9px;
    color: var(--accent);
    margin: 0;
  }
  .hint {
    margin: 8px 0 0;
    padding: 8px 0 0;
    font-size: 9px;
    color: var(--edge);
    border-top: 1px solid var(--border-frost-divider);
    line-height: 1.35;
  }
  .empty {
    padding: 16px 12px;
    font-size: 11px;
    color: var(--edge);
    display: flex;
    flex-direction: column;
    gap: 12px;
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

  @container (max-width: 340px) {
    .profile {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
