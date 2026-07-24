<script lang="ts">
  import { get } from 'svelte/store'
  import ThemeAppearanceSection from '../studio/ThemeAppearanceSection.svelte'
  import { appearanceSectionAtDefaults, resetPreferencesSection } from '../../preferences/reset'
  import { studioTheme } from '../../studio/studioTheme'
  import './settingsForm.css'

  let themeSnapshot = $state(get(studioTheme))
  studioTheme.subscribe((v) => {
    themeSnapshot = v
  })

  const atDefaults = $derived(appearanceSectionAtDefaults(themeSnapshot.prefs))
</script>

<div class="settings-form settings-appearance">
  <ThemeAppearanceSection layout="settings" />

  <div class="settings-actions">
    <button
      type="button"
      class="settings-reset-btn"
      disabled={atDefaults}
      onclick={() => resetPreferencesSection('appearance')}
    >
      Reset Appearance section
    </button>
  </div>
</div>

<style>
  .settings-appearance :global(.collapse-section) {
    margin: 0;
    background: transparent;
  }
  .settings-appearance :global(.save-row) {
    max-width: 20rem;
  }
  .settings-appearance :global(.save-input) {
    flex: 1 1 8rem;
    width: auto;
    max-width: 14rem;
  }
</style>
