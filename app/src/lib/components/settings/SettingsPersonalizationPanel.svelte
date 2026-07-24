<script lang="ts">
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import {
    athleteProfile,
    setAthleteProfile,
    setStudioConfig,
    studioConfig,
  } from '../../store'
  import type { AthleteProfile } from '../../types-athlete'
  import { personalizationAllowed } from '../../governance/featureGate'
  import { athletePlanningAtDefaults, resetPreferencesSection } from '../../preferences/reset'
  import SettingsSection from './SettingsSection.svelte'
  import SettingsToggleRow from './SettingsToggleRow.svelte'
  import './settingsForm.css'

  let profile = $state<AthleteProfile | null>(null)
  let studioPrefs = $state({
    blockPathTimeOverlap: false,
    showIceCoverageHeatmap: false,
    showPathDirectionMarkers: false,
    showElementNumbering: false,
    showChapterMarkerColors: true,
  })

  athleteProfile.subscribe((v) => {
    profile = v
  })
  studioConfig.subscribe((v) => {
    studioPrefs = {
      blockPathTimeOverlap: v.blockPathTimeOverlap,
      showIceCoverageHeatmap: v.showIceCoverageHeatmap,
      showPathDirectionMarkers: v.showPathDirectionMarkers,
      showElementNumbering: v.showElementNumbering,
      showChapterMarkerColors: v.showChapterMarkerColors,
    }
  })

  const stretchFloorsActive = $derived(personalizationAllowed('STRETCH_FLOORS', profile))
  const planningAtDefaults = $derived(athletePlanningAtDefaults(profile))

  function onMinStretchChange(value: number) {
    if (!profile || !stretchFloorsActive) return
    setAthleteProfile({
      ...profile,
      planning: {
        ...profile.planning,
        minStretchIndex: Math.max(0, Math.round(value)),
      },
    })
  }

  function onMinZonePctChange(value: number) {
    if (!profile || !stretchFloorsActive) return
    setAthleteProfile({
      ...profile,
      planning: {
        ...profile.planning,
        minZoneFraction: Math.max(0, Math.min(50, Math.round(value))) / 100,
      },
    })
  }
</script>

{#if profile}
  <div class="settings-form">
    <SettingsSection title="Timeline warnings">
      <SettingsToggleRow
        label="Block moves into path glide time"
        checked={studioPrefs.blockPathTimeOverlap}
        footnote="When off, overlapping a glide path shows a warning. When on, timeline drags that cut into path time are rejected."
        onchange={(checked) => setStudioConfig({ blockPathTimeOverlap: checked })}
      />
    </SettingsSection>

    <SettingsSection title="Rink settings">
      <div class="settings-toggle-stack">
        <SettingsToggleRow
          label="Show path markers"
          checked={studioPrefs.showPathDirectionMarkers}
          onchange={(checked) => setStudioConfig({ showPathDirectionMarkers: checked })}
        />
        <SettingsToggleRow
          label="Show element numbering"
          checked={studioPrefs.showElementNumbering}
          onchange={(checked) => setStudioConfig({ showElementNumbering: checked })}
        />
        <SettingsToggleRow
          label="Chapter colors on markers"
          checked={studioPrefs.showChapterMarkerColors}
          footnote="Rings deepen with each chapter when the program has two or more. Off or fewer than two chapters keeps today's neutral markers."
          onchange={(checked) => setStudioConfig({ showChapterMarkerColors: checked })}
        />
      </div>
      <p class="settings-footnote">
        Path markers place direction chevrons every 3 m along blade paths. Element numbering shows
        program order beside each rink marker. Chapter rings tint element markers only — paths stay neutral.
      </p>
    </SettingsSection>

    <SettingsSection title="Heatmap settings">
      <SettingsToggleRow
        label="Show coverage heatmap on rink"
        checked={studioPrefs.showIceCoverageHeatmap}
        onchange={(checked) => setStudioConfig({ showIceCoverageHeatmap: checked })}
      />
      <div class="settings-control-grid heatmap-grid">
        <div class="settings-control-cell" class:locked={!stretchFloorsActive}>
          <span class="settings-control-label">Min stretch (0 = off)</span>
          <DecimalStepper
            value={profile.planning?.minStretchIndex ?? 0}
            min={0}
            max={100}
            step={1}
            format={(n) => String(Math.round(n))}
            editable
            readonly={!stretchFloorsActive}
            ariaLabel="Minimum stretch index"
            onChange={onMinStretchChange}
            onManualChange={onMinStretchChange}
          />
        </div>
        <div class="settings-control-cell" class:locked={!stretchFloorsActive}>
          <span class="settings-control-label">Min zone % (0 = off)</span>
          <DecimalStepper
            value={Math.round((profile.planning?.minZoneFraction ?? 0) * 100)}
            min={0}
            max={50}
            step={1}
            format={(n) => String(Math.round(n))}
            editable
            readonly={!stretchFloorsActive}
            ariaLabel="Minimum zone percent"
            onChange={onMinZonePctChange}
            onManualChange={onMinZonePctChange}
          />
        </div>
      </div>
      <p class="settings-footnote">
        {#if stretchFloorsActive}
          Heatmap overlay uses drawn paths (1.5 m blade corridor). Stretch floors flag programs in the PCS tab.
        {:else}
          Stretch floors are locked until consent is attested on the Athlete tab.
        {/if}
      </p>
    </SettingsSection>

    <div class="settings-actions">
      <button
        type="button"
        class="settings-reset-btn"
        disabled={planningAtDefaults}
        onclick={() => resetPreferencesSection('athlete')}
      >
        Reset heatmap floors
      </button>
    </div>
  </div>
{:else}
  <p class="settings-placeholder">Load or create an athlete profile to edit personalization defaults.</p>
{/if}

<style>
  .heatmap-grid {
    margin-top: 8px;
  }
</style>
