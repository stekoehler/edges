<script lang="ts">
  import {
    athleteProfile,
    ensureAthleteProfile,
    importAthleteProfile,
    setAthleteProfile,
    updateElement,
  } from '../store'
  import {
    AGE_GROUP_OPTIONS,
    FEDERATION_OPTIONS,
    RULESET_OPTIONS,
    type AthleteProfile,
    type GlideSpeedPreset,
  } from '../types-athlete'
  import {
    GLIDE_SPEED_BY_AGE_GROUP,
    autoGlideSpeedHint,
    glideSpeedLabel,
    resolveGlideSpeedMps,
  } from '../studio/glideSpeed'
  import { resolveDefaultSuccessRate } from '../studio/rosterSuccess'
  import RosterEditor from './athlete/RosterEditor.svelte'

  interface Props {
    selected?: string | null
  }

  let { selected = null }: Props = $props()

  type Tab = 'athlete' | 'config'
  let tab = $state<Tab>('athlete')
  let profile = $state<AthleteProfile | null>(null)
  let fileInput: HTMLInputElement | undefined = $state()
  let statusMsg = $state('')

  athleteProfile.subscribe((v) => {
    profile = v
  })

  function patch(partial: Partial<AthleteProfile>) {
    if (!profile) return
    setAthleteProfile({ ...profile, ...partial })
  }

  function onText(field: keyof AthleteProfile, e: Event) {
    patch({ [field]: (e.target as HTMLInputElement).value } as Partial<AthleteProfile>)
  }

  function onAge(e: Event) {
    if (!profile) return
    const raw = (e.target as HTMLInputElement).value
    if (raw === '') {
      patch({ age: undefined })
      return
    }
    const age = Number(raw)
    patch({ age: Number.isFinite(age) && age > 0 ? age : undefined })
  }

  function onSelect(field: keyof AthleteProfile, e: Event) {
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

  function onDefaultSuccessRate(e: Event) {
    if (!profile) return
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

  function onConsentInput(e: Event) {
    if (!profile) return
    const consentScope = (e.target as HTMLSelectElement).value as NonNullable<
      AthleteProfile['provenance']
    >['consentScope']
    setAthleteProfile({
      ...profile,
      provenance: { ...profile.provenance, consentScope, lastUpdated: new Date().toISOString() },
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
      importAthleteProfile(data)
      statusMsg = `Loaded ${file.name}`
    } catch {
      statusMsg = 'Could not read profile file'
    }
    input.value = ''
  }
</script>

<div class="athlete-pane pane-fill">
  <div class="tabs">
    <button type="button" class:active={tab === 'athlete'} onclick={() => (tab = 'athlete')}>Athlete</button>
    <button type="button" class:active={tab === 'config'} onclick={() => (tab = 'config')}>Config</button>
  </div>

  {#if profile}
    {#if tab === 'athlete'}
      <div class="profile">
        <label>
          <span>Name</span>
          <input value={profile.label} oninput={(e) => onText('label', e)} />
        </label>
        <label>
          <span>Age</span>
          <input
            class="data"
            type="number"
            min="1"
            max="99"
            placeholder="—"
            value={profile.age != null && profile.age > 0 ? profile.age : ''}
            oninput={onAge}
          />
        </label>
        <label>
          <span>Age group</span>
          <select class="ui-select" value={profile.ageGroup ?? ''} onchange={(e) => onSelect('ageGroup', e)}>
            <option value="">—</option>
            {#each AGE_GROUP_OPTIONS as g}
              <option value={g}>{g}</option>
            {/each}
          </select>
        </label>
        <label>
          <span>Discipline</span>
          <select class="ui-select" value={profile.discipline} onchange={(e) => onSelect('discipline', e)}>
            <option value="singles">Singles</option>
            <option value="pairs">Pairs</option>
            <option value="ice_dance">Ice dance</option>
          </select>
        </label>
        <label class="wide">
          <span>Club</span>
          <input value={profile.club ?? ''} oninput={(e) => onText('club', e)} />
        </label>
        <label>
          <span>Federation</span>
          <select class="ui-select" value={profile.federation ?? ''} onchange={(e) => onSelect('federation', e)}>
            <option value="">—</option>
            {#each FEDERATION_OPTIONS as f}
              <option value={f}>{f}</option>
            {/each}
          </select>
        </label>
        <label class="wide">
          <span>Ruleset</span>
          <select class="ui-select" value={profile.rulesetId ?? ''} onchange={(e) => onSelect('rulesetId', e)}>
            {#each RULESET_OPTIONS as r}
              <option value={r}>{r}</option>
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
    {:else}
      <div class="config">
        <label>
          <span>Ruleset profile</span>
          <select class="ui-select" value={profile.rulesetId ?? ''} onchange={(e) => onSelect('rulesetId', e)}>
            {#each RULESET_OPTIONS as r}
              <option value={r}>{r}</option>
            {/each}
          </select>
        </label>
        <label>
          <span>Consent scope</span>
          <select
            class="ui-select"
            value={profile.provenance?.consentScope ?? 'own-athlete'}
            onchange={onConsentInput}
          >
            <option value="own-athlete">Own athlete</option>
            <option value="athlete-consented">Athlete consented</option>
            <option value="public-analysis-only">Public analysis only</option>
          </select>
        </label>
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
        <label>
          <span>Default success rate (new skills, %)</span>
          <input
            class="data"
            type="number"
            min="5"
            max="100"
            step="1"
            value={defaultSuccessPct}
            oninput={onDefaultSuccessRate}
          />
        </label>
        <p class="config-note">
          Applied when you click a cell to mark it known. Right-click a known cell to override per
          skill.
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
        <div class="load-row">
          <button type="button" onclick={loadDemo}>Load demo</button>
          <button type="button" onclick={triggerImport}>Import profile…</button>
          <input bind:this={fileInput} type="file" accept=".json,application/json" class="sr-only" onchange={onFilePick} />
        </div>
        {#if statusMsg}
          <p class="status">{statusMsg}</p>
        {/if}
        <p class="config-note">
          Ruleset drives compliance checking. Consent scope gates import and profiling per governance.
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
  .config label {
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
