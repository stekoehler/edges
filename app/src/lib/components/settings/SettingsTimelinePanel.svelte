<script lang="ts">
  import { resetPreferencesSection, timelineSectionAtDefaults } from '../../preferences/reset'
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

  const atDefaults = $derived(timelineSectionAtDefaults(prefs))
</script>

<div class="settings-form">
  <SettingsSection
    title="Beat placement"
    description="Show beat grid uses the Beats chip on the timeline header — not duplicated here."
  >
    <SettingsToggleRow
      label="Snap placement to beat grid"
      checked={prefs.snapToBeat}
      footnote="Quantize timeline placement to the music beat map when enabled."
      onchange={(checked) => setStudioConfig({ snapToBeat: checked })}
    />
  </SettingsSection>

  <div class="settings-actions">
    <button
      type="button"
      class="settings-reset-btn"
      disabled={atDefaults}
      onclick={() => resetPreferencesSection('timeline')}
    >
      Reset Timeline section
    </button>
  </div>
</div>
