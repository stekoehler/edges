<script lang="ts">
  import { athleteProfile, ensureAthleteProfile, importAthleteProfile, setAthleteProfile } from '../../store'
  import type { AthleteProfile } from '../../types-athlete'
  import { DATA_SOURCE_OPTIONS } from './athleteProfileOptions'
  import SettingsRow from './SettingsRow.svelte'
  import SettingsSection from './SettingsSection.svelte'
  import SettingsToggleRow from './SettingsToggleRow.svelte'
  import './settingsForm.css'

  let profile = $state<AthleteProfile | null>(null)
  let fileInput: HTMLInputElement | undefined = $state()
  let statusMsg = $state('')
  let importAttestConsent = $state(false)

  athleteProfile.subscribe((v) => {
    profile = v
  })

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

<div class="settings-form">
  <SettingsSection title="Athlete profile data">
    {#if profile}
      <SettingsRow label="Data source" wide>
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
      </SettingsRow>

      <SettingsToggleRow
        label="Attest consent when importing profile (otherwise personalization stays gated)"
        checked={importAttestConsent}
        onchange={(checked) => (importAttestConsent = checked)}
      />

      <div class="settings-actions">
        <button type="button" class="settings-reset-btn" onclick={loadDemo}>Load demo</button>
        <button type="button" class="settings-reset-btn" onclick={triggerImport}>Import profile…</button>
        <input bind:this={fileInput} type="file" accept=".json,application/json" class="sr-only" onchange={onFilePick} />
      </div>

      {#if statusMsg}
        <p class="settings-footnote">{statusMsg}</p>
      {/if}

      <p class="settings-footnote">
        Competition rules live on the Program tab. Personalization (land-rates, optimizer) requires logged
        consent on the Athlete tab.
      </p>
    {:else}
      <p class="settings-placeholder">No athlete profile loaded.</p>
      <div class="settings-actions">
        <button type="button" class="settings-reset-btn" onclick={loadDemo}>Load demo roster</button>
        <button type="button" class="settings-reset-btn" onclick={triggerImport}>Import profile…</button>
        <input bind:this={fileInput} type="file" accept=".json,application/json" class="sr-only" onchange={onFilePick} />
      </div>
    {/if}
  </SettingsSection>
</div>
