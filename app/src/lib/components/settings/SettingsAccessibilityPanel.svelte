<script lang="ts">
  import { studioConfig } from '../../store'
  import { setUiScale } from '../../studio/uiScalePrefs'
  import type { UiScale } from '../../studio/uiScale'
  import SettingsSection from './SettingsSection.svelte'
  import './settingsForm.css'

  let uiScale = $state<UiScale>('default')

  studioConfig.subscribe((cfg) => {
    uiScale = cfg.uiScale ?? 'default'
  })

  function selectScale(scale: UiScale) {
    if (scale === uiScale) return
    setUiScale(scale)
  }
</script>

<div class="settings-form">
  <SettingsSection title="Interface size">
    <p class="settings-field-hint">
      Scales text, controls, spacing, and timeline lanes. Switching size adjusts rink glyph scale to
      match — override anytime under Glyphs.
    </p>
    <div
      class="ui-scale-toggle design-segment-control segment-control--fit"
      role="group"
      aria-label="Interface size"
    >
      <button
        type="button"
        class="design-segment-btn"
        class:active={uiScale === 'default'}
        onclick={() => selectScale('default')}
      >
        Default
      </button>
      <button
        type="button"
        class="design-segment-btn"
        class:active={uiScale === 'large'}
        onclick={() => selectScale('large')}
      >
        Large
      </button>
    </div>
  </SettingsSection>
</div>

<style>
  .settings-field-hint {
    margin: 0 0 var(--space-2);
    font-size: var(--type-sm);
    line-height: 1.4;
    color: var(--edge);
  }

  .ui-scale-toggle {
    align-self: flex-start;
  }
</style>
