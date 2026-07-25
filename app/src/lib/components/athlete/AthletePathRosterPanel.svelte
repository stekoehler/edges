<script lang="ts">
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import type { AthleteProfile, GlideSpeedPreset } from '../../types-athlete'
  import { isuCategoryOptions } from '../../studio/ageGroupResolver'
  import { resolveGlideSpeedMps } from '../../studio/glideSpeed'
  import { formatDecimal } from '../../studio/formatNumber'
  import { resolveDefaultSuccessRate } from '../../studio/rosterSuccess'
  import { personalizationAllowed } from '../../governance/featureGate'
  import '../contextForm.css'

  interface Props {
    profile: AthleteProfile
    programGlideMps: number
    designSpeedMismatch: boolean
    onpatch: (planning: AthleteProfile['planning']) => void
  }

  let { profile, programGlideMps, designSpeedMismatch, onpatch }: Props = $props()

  const glidePreset = $derived(profile.planning?.glideSpeedPreset ?? 'auto')
  const glideSelectValue = $derived(glidePreset === 'custom' ? 'custom' : 'auto')
  const resolvedGlide = $derived(resolveGlideSpeedMps(profile))
  const glideSpeedDisplay = $derived(
    glidePreset === 'custom'
      ? (profile.planning?.glideSpeedMps ?? resolvedGlide)
      : resolvedGlide,
  )
  const defaultSuccessPct = $derived(Math.round(resolveDefaultSuccessRate(profile.planning) * 100))
  const rosterPersonalized = $derived(personalizationAllowed('ROSTER_SUCCESS_RATES', profile))
  const isuLevelLabel = $derived(
    isuCategoryOptions().find((level) => level.id === profile.isuCategory)?.label ??
      profile.isuCategory ??
      '',
  )
  const glideLinkedToIsu = $derived(!!profile.isuCategory && glidePreset !== 'custom')
  const autoGlideLabel = $derived(
    glideLinkedToIsu ? sentenceCase(isuLevelLabel) : 'From athlete level',
  )

  function sentenceCase(label: string): string {
    const trimmed = label.trim()
    if (!trimmed) return trimmed
    const words = trimmed.split(/\s+/)
    return words
      .map((word, index) => {
        const lower = word.toLowerCase()
        if (index === 0) return lower.charAt(0).toUpperCase() + lower.slice(1)
        return lower
      })
      .join(' ')
  }

  function onGlidePreset(e: Event) {
    const preset = (e.target as HTMLSelectElement).value as Extract<GlideSpeedPreset, 'auto' | 'custom'>
    const planning = { ...profile.planning, glideSpeedPreset: preset }

    if (preset === 'custom') {
      if (planning.glideSpeedMps == null) {
        planning.glideSpeedMps = resolveGlideSpeedMps(profile)
      }
    } else {
      planning.glideSpeedPreset = 'auto'
      delete planning.glideSpeedMps
    }
    onpatch(planning)
  }

  function onGlideCustomChange(value: number) {
    if (glidePreset !== 'custom') return
    const mps = Math.min(8, Math.max(1, Math.round(value * 10) / 10))
    onpatch({
      ...profile.planning,
      glideSpeedPreset: 'custom',
      glideSpeedMps: mps,
    })
  }

  function onDefaultSuccessRateChange(value: number) {
    if (!rosterPersonalized) return
    const planning = { ...profile.planning }
    if (!Number.isFinite(value) || value <= 0) {
      delete planning.defaultSuccessRate
    } else {
      planning.defaultSuccessRate = Math.max(0.05, Math.min(1, value / 100))
    }
    onpatch(planning)
  }
</script>

<div class="context-form-grid context-form-grid--pad-block" aria-label="Path and roster">
  <label class="context-field">
    <span>Glide preset</span>
    <select
      class="ui-select"
      value={glideSelectValue}
      title={glideLinkedToIsu ? 'Linked to ISU category above' : 'Resolve from jurisdiction and level'}
      onchange={onGlidePreset}
    >
      <option value="auto">{autoGlideLabel}</option>
      <option value="custom">Custom</option>
    </select>
  </label>
  <label class="context-field">
    <span>Speed (m/s)</span>
    <DecimalStepper
      value={glideSpeedDisplay}
      min={1}
      max={8}
      step={0.1}
      format={(n) => formatDecimal(n, 1)}
      editable={glidePreset === 'custom'}
      readonly={glidePreset !== 'custom'}
      ariaLabel="Glide speed in meters per second"
      title={glidePreset === 'custom' ? 'Custom glide speed (0.1 m/s steps)' : 'Resolved from preset'}
      onChange={onGlideCustomChange}
      onManualChange={onGlideCustomChange}
    />
  </label>
  <label class="context-field" class:context-field--locked={!rosterPersonalized}>
    <span>New element default success rate</span>
    <DecimalStepper
      value={defaultSuccessPct}
      min={5}
      max={100}
      step={1}
      format={(n) => String(Math.round(n))}
      editable
      readonly={!rosterPersonalized}
      ariaLabel="New element default success rate percent"
      onChange={onDefaultSuccessRateChange}
      onManualChange={onDefaultSuccessRateChange}
    />
  </label>
  <p class="context-form-hint">
    {#if designSpeedMismatch}
      Open program uses {formatDecimal(programGlideMps, 1)} m/s — profile is {formatDecimal(resolvedGlide, 1)} m/s.
      Use the recapture control above when you want the program to match.
    {:else if glideLinkedToIsu}
      Glide speed follows ISU category ({sentenceCase(isuLevelLabel)}). Choose custom to override.
    {:else}
      Glide speed is captured on the program at creation; success rate applies when you mark repertoire known.
    {/if}
    {#if !rosterPersonalized}
      Success rate is locked until consent is attested above.
    {/if}
  </p>
</div>
