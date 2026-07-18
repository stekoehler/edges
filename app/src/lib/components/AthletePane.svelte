<script lang="ts">
  import {
    athleteProfile,
    ensureAthleteProfile,
    importAthleteProfile,
    program,
    setAthleteProfile,
    setStudioConfig,
    studioConfig,
    type StudioConfig,
    updateElement,
  } from '../store'
  import {
    AGE_GROUP_OPTIONS,
    FEDERATION_OPTIONS,
    MAX_ATHLETE_AGE,
    MIN_ATHLETE_AGE,
    normalizeAthleteAge,
    type AthleteProfile,
    type GlideSpeedPreset,
  } from '../types-athlete'
  import {
    GLIDE_SPEED_BY_AGE_GROUP,
    autoGlideSpeedHint,
    glideSpeedLabel,
    resolveGlideSpeedMps,
  } from '../studio/glideSpeed'
  import { federationToJurisdiction } from '../studio/ageGroupResolver'
  import { resolveDefaultSuccessRate } from '../studio/rosterSuccess'
  import {
    consentAttestation,
    CONSENT_UNLOCK_HINT,
    grantConsent,
    hasPersonalizationConsent,
    revokeConsent,
  } from '../governance/consent'
  import { personalizationAllowed } from '../governance/featureGate'
  import RosterEditor from './athlete/RosterEditor.svelte'
  import ProgramSettingsPanel from './athlete/ProgramSettingsPanel.svelte'
  import AthleteLevelPanel from './athlete/AthleteLevelPanel.svelte'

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
  })
  let fileInput: HTMLInputElement | undefined = $state()
  let statusMsg = $state('')
  let importAttestConsent = $state(false)
  let consentChecked = $state(false)

  athleteProfile.subscribe((v) => {
    profile = v
  })
  program.subscribe((v) => {
    doc = v
  })
  studioConfig.subscribe((v) => {
    studioPrefs = v
  })

  function patch(partial: Partial<AthleteProfile>) {
    if (!profile) return
    setAthleteProfile({ ...profile, ...partial })
  }

  function onText(field: keyof AthleteProfile, e: Event) {
    if (['label', 'club'].includes(field) && !identityEditable) return
    patch({ [field]: (e.target as HTMLInputElement).value } as Partial<AthleteProfile>)
  }

  function onAge(e: Event) {
    if (!profile || !identityEditable) return
    const raw = (e.target as HTMLInputElement).value
    if (raw === '') {
      patch({ age: undefined })
      return
    }
    const age = normalizeAthleteAge(raw)
    patch({ age })
  }

  function onSelect(field: keyof AthleteProfile, e: Event) {
    if (
      ['ageGroup', 'discipline', 'federation', 'jurisdiction', 'domesticLevel', 'isuCategory'].includes(
        field,
      ) &&
      !identityEditable
    ) {
      return
    }
    patch({ [field]: (e.target as HTMLSelectElement).value } as Partial<AthleteProfile>)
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

  function onGlideCustom(e: Event) {
    if (!profile) return
    const raw = (e.target as HTMLInputElement).value
    const n = Number(raw)
    setAthleteProfile({
      ...profile,
      planning: {
        ...profile.planning,
        glideSpeedPreset: 'custom',
        glideSpeedMps: Number.isFinite(n) && n > 0 ? n : undefined,
      },
    })
  }

  const glidePreset = $derived(profile?.planning?.glideSpeedPreset ?? 'auto')
  const resolvedGlide = $derived(resolveGlideSpeedMps(profile))
  const defaultSuccessPct = $derived(Math.round(resolveDefaultSuccessRate(profile?.planning) * 100))
  const consentGranted = $derived(hasPersonalizationConsent(profile))
  const attestation = $derived(consentAttestation(profile))
  const identityEditable = $derived(personalizationAllowed('ATHLETE_IDENTITY', profile))
  const rosterPersonalized = $derived(personalizationAllowed('ROSTER_SUCCESS_RATES', profile))
  const stretchFloorsActive = $derived(personalizationAllowed('STRETCH_FLOORS', profile))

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
  function onFederation(e: Event) {
    if (!identityEditable) return
    const federation = (e.target as HTMLSelectElement).value
    const mapped = federationToJurisdiction(federation || undefined)
    patch({
      federation: federation || undefined,
      domesticLevel: undefined,
      ...(mapped ? { jurisdiction: mapped } : { jurisdiction: undefined }),
    })
  }

  function onDefaultSuccessRate(e: Event) {
    if (!profile || !rosterPersonalized) return
    const raw = (e.target as HTMLInputElement).value
    const pct = Number(raw)
    const planning = { ...profile.planning }
    if (!Number.isFinite(pct) || pct <= 0) {
      delete planning.defaultSuccessRate
    } else {
      planning.defaultSuccessRate = Math.max(0.05, Math.min(1, pct / 100))
    }
    setAthleteProfile({ ...profile, planning })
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
</script>

<div class="athlete-pane pane-fill">
  <div class="tabs">
    <button type="button" class:active={tab === 'athlete'} onclick={() => (tab = 'athlete')}>Skater</button>
    <button type="button" class:active={tab === 'program'} onclick={() => (tab = 'program')}>Program</button>
    <button type="button" class:active={tab === 'config'} onclick={() => (tab = 'config')}>Config</button>
  </div>

  {#if profile}
    {#if tab === 'athlete'}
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
        <label>
          <span>Age</span>
          <input
            class="data"
            type="number"
            min={MIN_ATHLETE_AGE}
            max={MAX_ATHLETE_AGE}
            step="1"
            placeholder="—"
            disabled={!identityEditable}
            value={profile.age != null ? profile.age : ''}
            oninput={onAge}
          />
        </label>
        <label>
          <span>Age group (legacy)</span>
          <select class="ui-select" disabled={!identityEditable} value={profile.ageGroup ?? ''} onchange={(e) => onSelect('ageGroup', e)}>
            <option value="">—</option>
            {#each AGE_GROUP_OPTIONS as g}
              <option value={g}>{g}</option>
            {/each}
          </select>
        </label>
        <AthleteLevelPanel
          {profile}
          programSegment={doc?.segment}
          disabled={!identityEditable}
          onpatch={(partial) => patch(partial)}
        />
        <label>
          <span>Discipline</span>
          <select class="ui-select" disabled={!identityEditable} value={profile.discipline} onchange={(e) => onSelect('discipline', e)}>
            <option value="singles">Singles</option>
            <option value="pairs">Pairs</option>
            <option value="ice_dance">Ice dance</option>
          </select>
        </label>
        <label class="wide">
          <span>Club</span>
          <input value={profile.club ?? ''} disabled={!identityEditable} oninput={(e) => onText('club', e)} />
        </label>
        <label>
          <span>Federation</span>
          <select
            class="ui-select"
            disabled={!identityEditable}
            value={profile.federation ?? ''}
            onchange={onFederation}
          >
            <option value="">—</option>
            {#each FEDERATION_OPTIONS as f}
              <option value={f}>{f}</option>
            {/each}
          </select>
        </label>
      </div>

      <div class="roster">
        <RosterEditor {profile} {selected} onapply={applyCode} />
      </div>
      <p class="hint">
        Click toggles known / not known · right-click known cell for success rate menu · double-click
        to apply to selected element.
      </p>
    {:else if tab === 'program'}
      <ProgramSettingsPanel />
    {:else}
      <div class="config">
        <div class="config-section">Personalization consent</div>
        {#if consentGranted && attestation}
          <p class="consent-status granted">Personalization unlocked for {profile.label}</p>
          <p class="consent-log">{attestation.statement}</p>
          <p class="consent-log data">
            Attested {new Date(attestation.timestampUtc).toLocaleString()} · {attestation.attestedBy}
          </p>
          <button type="button" class="consent-revoke" onclick={onRevokeConsent}>Revoke consent</button>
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
          <button type="button" class="consent-grant" disabled={!consentChecked} onclick={onGrantConsent}>
            Log consent attestation
          </button>
        {/if}
        <div class="config-section">Path & roster</div>
        <label>
          <span>Glide speed (path estimates)</span>
          <select class="ui-select" value={glidePreset} onchange={onGlidePreset}>
            <option value="auto">Auto ({autoGlideSpeedHint(profile)})</option>
            {#each AGE_GROUP_OPTIONS as g}
              <option value={g}>{g} · {glideSpeedLabel(GLIDE_SPEED_BY_AGE_GROUP[g])}</option>
            {/each}
            <option value="custom">Custom…</option>
          </select>
        </label>
        {#if glidePreset === 'custom'}
          <label>
            <span>Custom speed (m/s)</span>
            <input
              class="data"
              type="number"
              min="1"
              max="8"
              step="0.1"
              value={profile.planning?.glideSpeedMps ?? resolvedGlide}
              oninput={onGlideCustom}
            />
          </label>
        {/if}
        <p class="config-note glide-note">
          Used for path distance → glide-time hints on the rink. Senior default is 5.5 m/s; younger
          skaters use slower presets.
        </p>
        <label class:locked={!rosterPersonalized}>
          <span>Default success rate (new skills, %)</span>
          <input
            class="data"
            type="number"
            min="5"
            max="100"
            step="1"
            disabled={!rosterPersonalized}
            value={defaultSuccessPct}
            oninput={onDefaultSuccessRate}
          />
        </label>
        <p class="config-note">
          {#if rosterPersonalized}
            Applied when you click a cell to mark it known. Right-click a known cell to override per skill.
          {:else}
            Locked until consent is attested on Config → Personalization consent.
          {/if}
        </p>
        <div class="config-section">Studio timeline</div>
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
        <div class="config-section">Ice coverage</div>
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
            <input
              class="data"
              type="number"
              min="0"
              max="100"
              step="1"
              disabled={!stretchFloorsActive}
              value={profile.planning?.minStretchIndex ?? 0}
              oninput={(e) => {
                if (!stretchFloorsActive) return
                setAthleteProfile({
                  ...profile!,
                  planning: {
                    ...profile!.planning,
                    minStretchIndex: Number((e.target as HTMLInputElement).value) || 0,
                  },
                })
              }}
            />
          </label>
          <label class="mini-field">
            <span>Min zone % (0 = off)</span>
            <input
              class="data"
              type="number"
              min="0"
              max="50"
              step="1"
              disabled={!stretchFloorsActive}
              value={Math.round((profile.planning?.minZoneFraction ?? 0) * 100)}
              oninput={(e) => {
                if (!stretchFloorsActive) return
                const pct = Number((e.target as HTMLInputElement).value)
                setAthleteProfile({
                  ...profile!,
                  planning: {
                    ...profile!.planning,
                    minZoneFraction: Number.isFinite(pct) ? Math.max(0, pct) / 100 : 0,
                  },
                })
              }}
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
          <span>Data source</span>
          <input
            value={profile.provenance?.primarySource ?? 'coach-manual'}
            oninput={(e) =>
              setAthleteProfile({
                ...profile!,
                provenance: {
                  ...profile!.provenance,
                  primarySource: (e.target as HTMLInputElement).value,
                },
              })}
          />
        </label>
        <label class="toggle-row import-consent">
          <span class="switch">
            <input type="checkbox" bind:checked={importAttestConsent} />
            <span class="switch-track"></span>
          </span>
          <span class="toggle-label">Attest consent when importing profile (otherwise personalization stays gated)</span>
        </label>
        <div class="load-row">
          <button type="button" onclick={loadDemo}>Load demo</button>
          <button type="button" onclick={triggerImport}>Import profile…</button>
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
    {/if}
  {:else}
    <div class="empty">
      <p>Capture athlete info and known repertoire — or import a profile JSON.</p>
      <div class="load-row">
        <button type="button" onclick={loadDemo}>Load demo roster</button>
        <button type="button" onclick={triggerImport}>Import profile…</button>
        <input bind:this={fileInput} type="file" accept=".json,application/json" class="sr-only" onchange={onFilePick} />
      </div>
    </div>
  {/if}
</div>

<style>
  .athlete-pane {
    overflow: hidden;
  }
  .tabs {
    display: flex;
    border-bottom: 1px solid rgba(185, 215, 234, 0.4);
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
  }
  .tabs button.active {
    color: var(--ink);
    border-bottom-color: var(--accent);
  }
  .profile {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    padding: 10px 12px;
    flex: 0 0 auto;
    border-bottom: 1px solid rgba(185, 215, 234, 0.3);
    max-height: 42%;
    overflow-y: auto;
  }
  .profile label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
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
    color: #9a4500;
    background: rgba(230, 83, 0, 0.06);
    border: 1px solid rgba(230, 83, 0, 0.2);
    border-radius: 4px;
  }
  .config label:not(.toggle-row):not(.mini-field) {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
  }
  .profile input {
    padding: 5px 7px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.3);
    border-radius: 3px;
    font-size: 11px;
  }
  .config {
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
  .config input {
    padding: 5px 7px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.3);
    border-radius: 3px;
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
    color: var(--accent-forest);
    font-weight: 500;
  }
  .consent-log {
    margin: 4px 0 0;
    font-size: 9px;
    color: var(--ink);
    line-height: 1.35;
  }
  .consent-grant,
  .consent-revoke {
    align-self: flex-start;
    padding: 5px 10px;
    font-size: 10px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 4px;
    cursor: pointer;
  }
  .consent-grant:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .consent-revoke {
    color: #9a4500;
    border-color: rgba(230, 83, 0, 0.35);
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
  .switch {
    position: relative;
    display: inline-block;
    width: 34px;
    height: 18px;
    flex-shrink: 0;
  }
  .switch input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
    z-index: 1;
  }
  .switch-track {
    position: absolute;
    inset: 0;
    border-radius: 999px;
    background: rgba(185, 215, 234, 0.45);
    border: 1px solid rgba(185, 215, 234, 0.65);
    transition: background 0.15s ease, border-color 0.15s ease;
    pointer-events: none;
  }
  .switch-track::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 2px rgba(46, 74, 99, 0.18);
    transition: transform 0.15s ease;
  }
  .switch input:checked + .switch-track {
    background: rgba(4, 191, 173, 0.45);
    border-color: var(--accent-teal);
  }
  .switch input:checked + .switch-track::after {
    transform: translateX(16px);
  }
  .stretch-floor-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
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
  .mini-field input {
    width: 100%;
  }
  .glide-note {
    grid-column: 1 / -1;
  }
  .load-row {
    display: flex;
    gap: 8px;
    flex: 0 0 auto;
  }
  .load-row button {
    padding: 5px 10px;
    font-size: 10px;
    border: 1px solid rgba(185, 215, 234, 0.55);
    background: rgba(255, 255, 255, 0.35);
    border-radius: 4px;
    cursor: pointer;
  }
  .status {
    font-size: 9px;
    color: var(--accent);
    margin: 0;
  }
  .roster {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 4px 12px 10px;
  }
  .hint {
    flex: 0 0 auto;
    padding: 6px 12px 10px;
    font-size: 9px;
    color: var(--edge);
    border-top: 1px solid rgba(185, 215, 234, 0.3);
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
</style>
