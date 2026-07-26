<script lang="ts">
  import ConfirmDialog from '../studio/ConfirmDialog.svelte'
  import { athleteProfile, ensureAthleteProfile, importAthleteProfile, setAthleteProfile } from '../../store'
  import {
    exportCoachSettingsBundle,
    importCoachSettingsBundle,
    CoachSettingsFileError,
  } from '../../preferences/coachSettings'
  import type { AthleteProfile } from '../../types-athlete'
  import { DATA_SOURCE_OPTIONS } from './athleteProfileOptions'
  import SettingsRow from './SettingsRow.svelte'
  import SettingsSection from './SettingsSection.svelte'
  import SettingsToggleRow from './SettingsToggleRow.svelte'
  import './settingsForm.css'

  let profile = $state<AthleteProfile | null>(null)
  let profileFileInput: HTMLInputElement | undefined = $state()
  let settingsFileInput: HTMLInputElement | undefined = $state()
  let statusMsg = $state('')
  let importAttestConsent = $state(false)
  let confirmImportOpen = $state(false)
  let pendingSettingsJson = $state<string | null>(null)

  athleteProfile.subscribe((v) => {
    profile = v
  })

  async function loadDemo() {
    await ensureAthleteProfile()
    statusMsg = 'Demo profile loaded'
  }

  function triggerProfileImport() {
    profileFileInput?.click()
  }

  function exportSettings() {
    try {
      const json = exportCoachSettingsBundle()
      const date = new Date().toISOString().slice(0, 10)
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `edges-settings-${date}.edges-settings`
      a.click()
      URL.revokeObjectURL(url)
      statusMsg = 'Settings exported'
    } catch (err) {
      statusMsg = err instanceof Error ? err.message : 'Export failed'
    }
  }

  function triggerSettingsImport() {
    settingsFileInput?.click()
  }

  async function onSettingsFilePick(e: Event) {
    const input = e.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      pendingSettingsJson = await file.text()
      confirmImportOpen = true
    } catch {
      statusMsg = 'Could not read settings file'
      pendingSettingsJson = null
    }
  }

  function cancelSettingsImport() {
    confirmImportOpen = false
    pendingSettingsJson = null
  }

  function confirmSettingsImport() {
    confirmImportOpen = false
    const json = pendingSettingsJson
    pendingSettingsJson = null
    if (!json) return
    try {
      importCoachSettingsBundle(json)
      statusMsg = 'Settings imported — theme, layout, and athlete data replaced on this device'
    } catch (err) {
      statusMsg =
        err instanceof CoachSettingsFileError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Import failed'
    }
  }

  async function onProfileFilePick(e: Event) {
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
  <input
    bind:this={profileFileInput}
    type="file"
    accept=".json,application/json"
    hidden
    onchange={onProfileFilePick}
  />
  <input
    bind:this={settingsFileInput}
    type="file"
    accept=".edges-settings,application/json"
    hidden
    onchange={onSettingsFilePick}
  />

  <SettingsSection title="Coach settings backup">
    <p class="settings-footnote">
      Portable backup of theme, layout, shortcuts, compliance templates, and athlete data on this device.
      Does not include programs.
    </p>
    <div class="settings-actions">
      <button type="button" class="settings-reset-btn" onclick={exportSettings}>Export settings…</button>
      <button type="button" class="settings-reset-btn" onclick={triggerSettingsImport}>
        Import settings…
      </button>
    </div>
  </SettingsSection>

  <SettingsSection title="Athlete profile data">
    {#if profile}
      <SettingsRow label="Data source" wide>
        <select
          class="ui-select"
          aria-label="Data source"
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
        <button type="button" class="settings-reset-btn" onclick={triggerProfileImport}>Import profile…</button>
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
        <button type="button" class="settings-reset-btn" onclick={triggerProfileImport}>Import profile…</button>
      </div>
      {#if statusMsg}
        <p class="settings-footnote">{statusMsg}</p>
      {/if}
    {/if}
  </SettingsSection>
</div>

<ConfirmDialog
  open={confirmImportOpen}
  title="Replace all settings?"
  message="This will replace your current theme, layout, shortcuts, compliance templates, and athlete profile on this device. Programs are not affected."
  confirmLabel="Replace settings"
  cancelLabel="Cancel"
  danger={true}
  onConfirm={confirmSettingsImport}
  onCancel={cancelSettingsImport}
/>
