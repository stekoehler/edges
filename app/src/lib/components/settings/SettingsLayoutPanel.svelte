<script lang="ts">
  import { layoutSectionAtDefaults, resetPreferencesSection } from '../../preferences/reset'
  import { requestLayoutGeometryReset } from '../../studio/layoutReset'
  import { studioConfig, type StudioConfig } from '../../studio/studioConfig'
  import SettingsSection from './SettingsSection.svelte'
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

  const modeLabel = $derived(prefs.paneLayoutMode === 'floating' ? 'Floating' : 'Fixed (docked)')
  const modeAtDefaults = $derived(layoutSectionAtDefaults(prefs))
</script>

<div class="settings-form">
  <SettingsSection
    title="Pane layout"
    description="Use Fixed | Floating in the top bar for quick switching. This section resets saved geometry and manual overrides."
  >
    <p class="settings-footnote">Current mode: <strong>{modeLabel}</strong></p>
    <p class="settings-footnote">
      Fixed uses the docked video-editor grid. Floating lets you drag and resize panes. Below 960px width,
      panes auto-float unless you pinned a layout choice from the top bar.
    </p>
  </SettingsSection>

  <div class="settings-actions">
    <button
      type="button"
      class="settings-reset-btn"
      disabled={modeAtDefaults}
      onclick={() => resetPreferencesSection('layout')}
    >
      Reset layout mode overrides
    </button>
    <button type="button" class="settings-reset-btn" onclick={() => requestLayoutGeometryReset()}>
      Reset dock splits & floating positions
    </button>
  </div>
</div>

<style>
  strong {
    font-weight: 600;
    color: var(--ink);
  }
</style>
