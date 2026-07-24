<script lang="ts">
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import {
    athleteProfile,
    designSpeedDiffersFromAthlete,
    program,
    resolveDocumentDesignSpeedMps,
    setAthleteProfile,
  } from '../../store'
  import {
    AGE_GROUP_OPTIONS,
    type AthleteProfile,
    type GlideSpeedPreset,
  } from '../../types-athlete'
  import {
    GLIDE_SPEED_BY_AGE_GROUP,
    autoGlideSpeedHint,
    glideSpeedLabel,
    resolveGlideSpeedMps,
  } from '../../studio/glideSpeed'
  import { formatDecimal } from '../../studio/formatNumber'
  import { resolveDefaultSuccessRate } from '../../studio/rosterSuccess'
  import { personalizationAllowed } from '../../governance/featureGate'
  import { athletePlanningAtDefaults, resetPreferencesSection } from '../../preferences/reset'
  import SettingsField from './SettingsField.svelte'
  import SettingsFieldGrid from './SettingsFieldGrid.svelte'
  import SettingsRow from './SettingsRow.svelte'
  import SettingsSection from './SettingsSection.svelte'
  import './settingsForm.css'

  let profile = $state<AthleteProfile | null>(null)
  let doc = $state<import('../../types').ProgramDocument | null>(null)

  athleteProfile.subscribe((v) => {
    profile = v
  })
  program.subscribe((v) => {
    doc = v
  })

  const glidePreset = $derived(profile?.planning?.glideSpeedPreset ?? 'auto')
  const resolvedGlide = $derived(resolveGlideSpeedMps(profile))
  const programGlideMps = $derived(resolveDocumentDesignSpeedMps(doc))
  const designSpeedMismatch = $derived(designSpeedDiffersFromAthlete(doc, profile))
  const defaultSuccessPct = $derived(Math.round(resolveDefaultSuccessRate(profile?.planning) * 100))
  const rosterPersonalized = $derived(personalizationAllowed('ROSTER_SUCCESS_RATES', profile))
  const stretchFloorsActive = $derived(personalizationAllowed('STRETCH_FLOORS', profile))
  const planningAtDefaults = $derived(athletePlanningAtDefaults(profile))

  function onGlidePreset(e: Event) {
    if (!profile) return
    const preset = (e.target as HTMLSelectElement).value as GlideSpeedPreset
    const planning = { ...profile.planning, glideSpeedPreset: preset }
    if (preset !== 'custom') {
      delete planning.glideSpeedMps
    } else if (planning.glideSpeedMps == null) {
      planning.glideSpeedMps = resolveGlideSpeedMps(profile)
    }
    setAthleteProfile({ ...profile, planning })
  }

  function onGlideCustomChange(value: number) {
    if (!profile) return
    const mps = Math.min(8, Math.max(1, Math.round(value * 10) / 10))
    setAthleteProfile({
      ...profile,
      planning: {
        ...profile.planning,
        glideSpeedPreset: 'custom',
        glideSpeedMps: mps,
      },
    })
  }

  function onDefaultSuccessRateChange(value: number) {
    if (!profile || !rosterPersonalized) return
    const planning = { ...profile.planning }
    if (!Number.isFinite(value) || value <= 0) {
      delete planning.defaultSuccessRate
    } else {
      planning.defaultSuccessRate = Math.max(0.05, Math.min(1, value / 100))
    }
    setAthleteProfile({ ...profile, planning })
  }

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
    <SettingsSection
      title="Path & roster"
      description="Athlete profile defaults — program timing uses captured design speed (see Athlete tab)."
    >
      <SettingsRow label="Glide speed (profile default)" wide>
        <div class="glide-speed-row">
          <select class="ui-select" value={glidePreset} onchange={onGlidePreset}>
            <option value="auto">Auto ({autoGlideSpeedHint(profile)})</option>
            {#each AGE_GROUP_OPTIONS as g}
              <option value={g}>{g} · {glideSpeedLabel(GLIDE_SPEED_BY_AGE_GROUP[g])}</option>
            {/each}
            <option value="custom">Custom</option>
          </select>
          {#if glidePreset === 'custom'}
            <DecimalStepper
              value={profile.planning?.glideSpeedMps ?? resolvedGlide}
              min={1}
              max={8}
              step={0.1}
              format={(n) => formatDecimal(n, 1)}
              editable
              ariaLabel="Custom glide speed"
              title="Glide speed in m/s (0.1 steps)"
              onChange={onGlideCustomChange}
              onManualChange={onGlideCustomChange}
            />
          {/if}
        </div>
      </SettingsRow>
      <p class="settings-footnote">
        {#if designSpeedMismatch}
          Open program uses {glideSpeedLabel(programGlideMps)} — profile is {glideSpeedLabel(resolvedGlide)}.
          Recapture on the Athlete tab when you want the program to match.
        {:else}
          New programs capture this speed on the document at creation. Senior default is 5.5 m/s.
        {/if}
      </p>

      <SettingsRow label="Default success rate (new skills, %)" locked={!rosterPersonalized}>
        <DecimalStepper
          value={defaultSuccessPct}
          min={5}
          max={100}
          step={1}
          format={(n) => String(Math.round(n))}
          editable
          readonly={!rosterPersonalized}
          ariaLabel="Default success rate percent"
          onChange={onDefaultSuccessRateChange}
          onManualChange={onDefaultSuccessRateChange}
        />
      </SettingsRow>
      <p class="settings-footnote">
        {#if rosterPersonalized}
          Applied when you mark a roster cell known. Right-click a known cell to override per skill.
        {:else}
          Locked until consent is attested on the Athlete tab.
        {/if}
      </p>
    </SettingsSection>

    <SettingsSection title="Stretch floors">
      <SettingsFieldGrid perRow={2}>
        <SettingsField label="Min stretch (0 = off)" locked={!stretchFloorsActive}>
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
        </SettingsField>
        <SettingsField label="Min zone % (0 = off)" locked={!stretchFloorsActive}>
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
        </SettingsField>
      </SettingsFieldGrid>
      <p class="settings-footnote">
        {#if stretchFloorsActive}
          Flags programs below stretch floors in the PCS tab.
        {:else}
          Locked until consent is attested on the Athlete tab.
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
        Reset Personalization defaults
      </button>
    </div>
  </div>
{:else}
  <p class="settings-placeholder">Load or create an athlete profile to edit personalization defaults.</p>
{/if}

<style>
  .glide-speed-row {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
  }
  .glide-speed-row :global(select.ui-select) {
    width: auto;
    min-width: 10rem;
    max-width: 100%;
    flex: 1 1 10rem;
  }
  .glide-speed-row :global(.decimal-stepper) {
    flex: 0 0 auto;
    width: auto;
  }
</style>
