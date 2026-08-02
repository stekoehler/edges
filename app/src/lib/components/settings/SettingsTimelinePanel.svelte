<script lang="ts">
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import { durationDefaults, setDurationDefaults } from '../../preferences/durationPrefs'
  import { resetPreferencesSection, timelineSectionAtDefaults } from '../../preferences/reset'
  import { DEFAULT_STUDIO_CONFIG, setStudioConfig, studioConfig, type StudioConfig } from '../../studio/studioConfig'
  import type { DurationDefaults } from '../../studio/durationDefaults'
  import SettingsField from './SettingsField.svelte'
  import SettingsFieldGrid from './SettingsFieldGrid.svelte'
  import SettingsElementDurationOverrides from './SettingsElementDurationOverrides.svelte'
  import SettingsSection from './SettingsSection.svelte'
  import SettingsToggleRow from './SettingsToggleRow.svelte'
  import './settingsForm.css'

  let prefs = $state<StudioConfig>({ ...DEFAULT_STUDIO_CONFIG })
  let durations = $state<DurationDefaults>({
    element: 1.6,
    step: 2,
    transition: 2,
    movement: 2,
    container: 1.2,
    theatrical: 3,
    choreo: 2.5,
    pose: 2.5,
  })

  studioConfig.subscribe((v) => {
    prefs = v
  })
  durationDefaults.subscribe((v) => {
    durations = v
  })

  const atDefaults = $derived(timelineSectionAtDefaults(prefs))

  function patchDuration<K extends keyof DurationDefaults>(key: K, value: number) {
    setDurationDefaults({ [key]: value })
  }
</script>

<div class="settings-form">
  <SettingsSection title="Timeline Lanes">
    <div class="settings-toggle-stack">
      <SettingsToggleRow
        label="Show Chapters"
        checked={prefs.showTimelineChapters}
        onchange={(checked) => setStudioConfig({ showTimelineChapters: checked })}
      />
      <SettingsToggleRow
        label="Show Notes"
        checked={prefs.showTimelineNotes}
        onchange={(checked) => setStudioConfig({ showTimelineNotes: checked })}
      />
      <SettingsToggleRow
        label="Minimize music lane"
        checked={prefs.minimizeMusicLane}
        footnote="Collapse the music row to standard lane height — waveform stays visible."
        onchange={(checked) => setStudioConfig({ minimizeMusicLane: checked })}
      />
    </div>
  </SettingsSection>

  <SettingsSection
    title="Default clip durations"
    description="Applied when you place new events. Existing clips keep their stored duration — changing defaults does not rewrite the program. Jumps, spins, and turns/steps use a smarter built-in default by type/difficulty first — Element and Step below are the fallback for anything that doesn't match a known type or catalogue code."
  >
    <SettingsFieldGrid perRow={3}>
      <SettingsField label="Element">
        <DecimalStepper
          value={durations.element}
          min={0.5}
          max={12}
          step={0.1}
          format={(n) => n.toFixed(1)}
          editable
          ariaLabel="Default element duration"
          onChange={(n) => patchDuration('element', n)}
          onManualChange={(n) => patchDuration('element', n)}
        />
      </SettingsField>
      <SettingsField label="Step">
        <DecimalStepper
          value={durations.step}
          min={0.5}
          max={12}
          step={0.1}
          format={(n) => n.toFixed(1)}
          editable
          ariaLabel="Default step duration"
          onChange={(n) => patchDuration('step', n)}
          onManualChange={(n) => patchDuration('step', n)}
        />
      </SettingsField>
      <SettingsField label="Theatrical">
        <DecimalStepper
          value={durations.theatrical}
          min={0.5}
          max={15}
          step={0.1}
          format={(n) => n.toFixed(1)}
          editable
          ariaLabel="Default theatrical duration"
          onChange={(n) => patchDuration('theatrical', n)}
          onManualChange={(n) => patchDuration('theatrical', n)}
        />
      </SettingsField>
      <SettingsField label="Choreo">
        <DecimalStepper
          value={durations.choreo}
          min={0.5}
          max={12}
          step={0.1}
          format={(n) => n.toFixed(1)}
          editable
          ariaLabel="Default choreo duration"
          onChange={(n) => patchDuration('choreo', n)}
          onManualChange={(n) => patchDuration('choreo', n)}
        />
      </SettingsField>
      <SettingsField label="Pose">
        <DecimalStepper
          value={durations.pose}
          min={0.5}
          max={12}
          step={0.1}
          format={(n) => n.toFixed(1)}
          editable
          ariaLabel="Default pose duration"
          onChange={(n) => patchDuration('pose', n)}
          onManualChange={(n) => patchDuration('pose', n)}
        />
      </SettingsField>
      <SettingsField label="Container">
        <DecimalStepper
          value={durations.container}
          min={0.5}
          max={12}
          step={0.1}
          format={(n) => n.toFixed(1)}
          editable
          ariaLabel="Default compiled sequence container duration"
          onChange={(n) => patchDuration('container', n)}
          onManualChange={(n) => patchDuration('container', n)}
        />
      </SettingsField>
    </SettingsFieldGrid>
  </SettingsSection>

  <SettingsElementDurationOverrides />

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
