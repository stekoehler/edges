<script lang="ts">
  import { resetPreferencesSection, studioSectionAtDefaults } from '../../preferences/reset'
  import { setStudioConfig, studioConfig, type StudioConfig } from '../../studio/studioConfig'
  import SettingsSection from './SettingsSection.svelte'
  import SettingsToggleRow from './SettingsToggleRow.svelte'
  import './settingsForm.css'

  let prefs = $state<StudioConfig>({
    blockPathTimeOverlap: false,
    showIceCoverageHeatmap: false,
    snapToBeat: false,
    showBeatGrid: false,
    paneLayoutMode: 'docked',
    floatPanesManual: false,
    dockPanesManual: false,
  })

  studioConfig.subscribe((v) => {
    prefs = v
  })

  const studioAtDefaults = $derived(studioSectionAtDefaults(prefs))

  function resetStudio() {
    resetPreferencesSection('studio')
  }
</script>

<div class="settings-form">
  <SettingsSection title="Timeline warnings" description="Placement feedback when moves cut into path glide time.">
    <SettingsToggleRow
      label="Block moves into path glide time"
      checked={prefs.blockPathTimeOverlap}
      footnote="When off, overlapping a glide path shows a warning. When on, timeline drags that cut into path time are rejected."
      onchange={(checked) => setStudioConfig({ blockPathTimeOverlap: checked })}
    />
  </SettingsSection>

  <SettingsSection title="Rink overlay">
    <SettingsToggleRow
      label="Show coverage heatmap on rink"
      checked={prefs.showIceCoverageHeatmap}
      footnote="Teal dwell overlay from drawn paths (1.5 m blade corridor)."
      onchange={(checked) => setStudioConfig({ showIceCoverageHeatmap: checked })}
    />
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
