<script lang="ts">
  import { resetPreferencesSection, studioSectionAtDefaults } from '../../preferences/reset'
  import { DEFAULT_STUDIO_CONFIG, studioConfig, type StudioConfig } from '../../studio/studioConfig'
  import SettingsSection from './SettingsSection.svelte'
  import './settingsForm.css'

  let prefs = $state<StudioConfig>({ ...DEFAULT_STUDIO_CONFIG })

  studioConfig.subscribe((v) => {
    prefs = v
  })

  const studioAtDefaults = $derived(studioSectionAtDefaults(prefs))

  function resetStudio() {
    resetPreferencesSection('studio')
  }
</script>

<div class="settings-form">
  <SettingsSection
    title="Studio display & timeline"
    description="Rink overlays, path markers, and timeline overlap blocking moved to Personalization. Reset here restores those studio prefs to defaults."
  >
    <p class="settings-footnote">
      Open <strong>Settings → Personalization</strong> for path markers, element numbering, coverage
      heatmap, and glide-time blocking.
    </p>
  </SettingsSection>

  <div class="settings-actions">
    <button
      type="button"
      class="settings-reset-btn"
      disabled={studioAtDefaults}
      onclick={resetStudio}
    >
      Reset Studio section
    </button>
  </div>
</div>
