<script lang="ts">
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import SettingsField from '../settings/SettingsField.svelte'
  import SettingsFieldGrid from '../settings/SettingsFieldGrid.svelte'
  import ThemePresetChips from './ThemePresetChips.svelte'
  import '../settings/settingsForm.css'
  import {
    applyMaterialPreset,
    applyThemePreset,
    DEFAULT_THEME_INPUT,
    devArchivedPresets,
    devWipPresets,
    duplicateThemePrefs,
    exportThemeBundle,
    importThemeBundle,
    setStudioThemePrefs,
    type StudioThemePrefs,
  } from '../../studio/studioTheme'
  import { MATERIAL_PRESETS } from '../../theme/materialPresets'
  import type { ElevationStyle } from '../../theme/types'
  import type { GradientKind, Material as MaterialType, PaneBorderKind } from '../../theme/material'

  type MaterialKey = keyof Pick<
    MaterialType,
    | 'paneBg'
    | 'paneHeader'
    | 'border'
    | 'edge'
    | 'highlight'
    | 'blur'
    | 'saturation'
    | 'veilStrength'
    | 'glowStrength'
  >

  interface Props {
    prefs: StudioThemePrefs
    /** Settings overlay — intrinsic-width controls, inline label rows. */
    compact?: boolean
  }

  let { prefs, compact = false }: Props = $props()

  const PANE_HEADER_RATIO =
    DEFAULT_THEME_INPUT.glass.paneBg > 0
      ? DEFAULT_THEME_INPUT.glass.paneHeader / DEFAULT_THEME_INPUT.glass.paneBg
      : 5 / 3
  const CHROME_EDGE_RATIO = DEFAULT_THEME_INPUT.glass.edge / DEFAULT_THEME_INPUT.glass.border
  const CHROME_HIGHLIGHT_RATIO = DEFAULT_THEME_INPUT.glass.highlight / DEFAULT_THEME_INPUT.glass.border

  const ELEVATION_OPTIONS: { id: ElevationStyle; label: string }[] = [
    { id: 'auto', label: 'Auto' },
    { id: 'shadow', label: 'Shadow' },
    { id: 'glow', label: 'Glow' },
  ]

  const GRADIENT_OPTIONS: { id: GradientKind; label: string }[] = [
    { id: 'none', label: 'None' },
    { id: 'liquidGlass', label: 'Glass' },
    { id: 'metalSweep', label: 'Metal' },
    { id: 'iridescent', label: 'Irid' },
  ]

  const PANE_BORDER_OPTIONS: { id: PaneBorderKind; label: string }[] = [
    { id: 'solid', label: 'Solid' },
    { id: 'glass', label: 'Glass' },
  ]

  const POINTER_AXIS_OPTIONS: { id: 'angle' | 'hue' | 'position'; label: string }[] = [
    { id: 'angle', label: 'Angle' },
    { id: 'hue', label: 'Hue' },
    { id: 'position', label: 'Position' },
  ]

  const EDGE_RIM_OPTIONS: { id: 'far' | 'near'; label: string }[] = [
    { id: 'far', label: 'Far' },
    { id: 'near', label: 'Near' },
  ]

  let linkPane = $state(true)
  let linkChrome = $state(true)
  let importError = $state<string | null>(null)

  const showPaneGlow = $derived(prefs.mode === 'dark' || prefs.material.elevationStyle === 'glow')
  const gradientKind = $derived(prefs.material.gradient.kind)
  const paneBorderKind = $derived(prefs.material.pane.kind)
  const wipPresets = $derived(devWipPresets(prefs.mode))
  const archivedPresets = $derived(devArchivedPresets(prefs.mode))
  const labThemeChips = $derived([
    ...archivedPresets.map((p) => ({
      id: p.id,
      label: p.label,
      description: p.description ? `${p.description} · archived` : 'Archived',
    })),
    ...wipPresets.map((p) => ({
      id: p.id,
      label: p.label,
      description: p.description ? `${p.description} · WIP` : 'Work in progress',
    })),
  ])
  const wipPresetIds = $derived(new Set(wipPresets.map((p) => p.id)))

  function commitMaterial(material: MaterialType) {
    setStudioThemePrefs({ material, presetId: null, materialId: null })
  }

  function roundGlass(n: number): number {
    return Math.round(n * 100) / 100
  }

  function patchMaterial(key: MaterialKey, value: number) {
    const material = { ...prefs.material, [key]: value }
    if (linkPane && key === 'paneBg') {
      material.paneHeader = roundGlass(Math.min(1, value * PANE_HEADER_RATIO))
    }
    if (linkChrome && key === 'border') {
      material.edge = roundGlass(Math.min(1, value * CHROME_EDGE_RATIO))
      material.highlight = roundGlass(Math.min(1, value * CHROME_HIGHLIGHT_RATIO))
    }
    setStudioThemePrefs({ material, presetId: null, materialId: null })
  }

  function patchGrain(key: 'strength' | 'scale', value: number) {
    commitMaterial({ ...prefs.material, grain: { ...prefs.material.grain, [key]: value } })
  }

  function patchSpecular(key: 'strength' | 'hardness', value: number) {
    commitMaterial({ ...prefs.material, specular: { ...prefs.material.specular, [key]: value } })
  }

  function patchEdgeRim(key: 'strength', value: number) {
    commitMaterial({ ...prefs.material, edgeRim: { ...prefs.material.edgeRim, [key]: value } })
  }

  function setEdgeRimSide(side: 'far' | 'near') {
    commitMaterial({ ...prefs.material, edgeRim: { ...prefs.material.edgeRim, side } })
  }

  function patchPointer(key: 'influence', value: number) {
    commitMaterial({ ...prefs.material, pointer: { ...prefs.material.pointer, [key]: value } })
  }

  function setPointerAxis(axis: 'hue' | 'angle' | 'position') {
    commitMaterial({ ...prefs.material, pointer: { ...prefs.material.pointer, axis } })
  }

  function patchAmbient(key: 'speed' | 'amplitude', value: number) {
    commitMaterial({ ...prefs.material, ambient: { ...prefs.material.ambient, [key]: value } })
  }

  function patchGradient(patch: Partial<MaterialType['gradient']>) {
    commitMaterial({ ...prefs.material, gradient: { ...prefs.material.gradient, ...patch } })
  }

  function setPaneKind(kind: PaneBorderKind) {
    commitMaterial({ ...prefs.material, pane: { kind } })
  }

  function setGradientKind(kind: GradientKind) {
    const base = { ...prefs.material.gradient, kind }
    if (kind === 'metalSweep') {
      commitMaterial({
        ...prefs.material,
        gradient: {
          kind,
          deltaL: base.deltaL ?? 0.4,
          chroma: base.chroma ?? 0.035,
          hueLock: base.hueLock ?? 4,
          darkBand: base.darkBand ?? { at: 0.55, depth: 0.12 },
          stops: base.stops ?? 7,
        },
      })
      return
    }
    if (kind === 'iridescent') {
      commitMaterial({
        ...prefs.material,
        gradient: {
          kind,
          deltaL: base.deltaL ?? 0.08,
          deltaH: base.deltaH ?? 90,
          chromaPeak: base.chromaPeak ?? 0.18,
          fresnelBias: base.fresnelBias ?? 0.6,
          stops: base.stops ?? 6,
        },
        enabledOn: ['chrome', 'pane', 'paneHeader', 'overlay', 'accent'],
      })
      return
    }
    if (kind === 'liquidGlass') {
      commitMaterial({
        ...prefs.material,
        gradient: { kind: 'liquidGlass' },
        specular: { strength: 0.32, hardness: 0.8 },
        edgeRim: { strength: 0.45, side: 'near' },
        pointer: { influence: 0, axis: 'angle' },
      })
      return
    }
    commitMaterial({ ...prefs.material, gradient: { kind: 'none' } })
  }

  function patchChromaIceDepth(value: number) {
    setStudioThemePrefs({
      chromaDerive: { ...prefs.chromaDerive, iceDepth: value },
      presetId: null,
    })
  }

  function patchChromaRinkGlow(value: number) {
    setStudioThemePrefs({
      chromaDerive: { ...prefs.chromaDerive, rinkGlowStrength: value },
      presetId: null,
    })
  }

  function setElevationStyle(style: ElevationStyle) {
    setStudioThemePrefs({
      material: { ...prefs.material, elevationStyle: style },
      presetId: null,
      materialId: null,
    })
  }

  function exportJson() {
    const blob = new Blob([exportThemeBundle(prefs, 'Exported appearance')], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'edges-appearance.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  function triggerImport() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json,.json'
    input.onchange = async () => {
      importError = null
      const file = input.files?.[0]
      if (!file) return
      try {
        const text = await file.text()
        const bundle = importThemeBundle(text)
        setStudioThemePrefs({ ...bundle.prefs })
      } catch (err) {
        importError = err instanceof Error ? err.message : 'Import failed'
      }
    }
    input.click()
  }

  function duplicateCurrent() {
    const dup = duplicateThemePrefs(prefs)
    setStudioThemePrefs({ ...dup, presetId: null, materialId: null })
  }
  function applyLabTheme(id: string) {
    if (wipPresetIds.has(id)) {
      applyThemePreset(id, { allowWip: true })
      return
    }
    applyThemePreset(id, { allowArchived: true })
  }
</script>

<div class="dev-panel" class:dev-panel--compact={compact}>
  <ThemePresetChips
    chips={[
      { id: 'duplicate', label: 'Duplicate current' },
      { id: 'export', label: 'Export JSON' },
      { id: 'import', label: 'Import JSON' },
    ]}
    activeId={null}
    ariaLabel="Theme authoring"
    onSelect={(id) => {
      if (id === 'duplicate') duplicateCurrent()
      else if (id === 'export') exportJson()
      else if (id === 'import') triggerImport()
    }}
  />
  {#if importError}
    <p class="dev-error">{importError}</p>
  {/if}

  <div class="dev-section-label">Lab themes</div>
  <p class="dev-hint">Archived and work-in-progress presets</p>
  {#if labThemeChips.length > 0}
    <ThemePresetChips
      chips={labThemeChips}
      activeId={prefs.presetId}
      ariaLabel="Lab themes"
      singleRow
      onSelect={applyLabTheme}
    />
  {:else}
    <p class="dev-hint">No lab themes for {prefs.mode} mode.</p>
  {/if}

  <div class="dev-section-label">Material presets</div>
  <ThemePresetChips
    chips={MATERIAL_PRESETS.map((p) => ({ id: p.id, label: p.label, description: p.description }))}
    activeId={prefs.materialId}
    ariaLabel="Material presets"
    singleRow
    onSelect={(id) => applyMaterialPreset(id)}
  />
  {#if prefs.material.gradient.kind === 'iridescent'}
    <p class="dev-hint">
      Iridescent layers on your chroma theme — frosted glass underneath, spectral sheen on panes and accents.
      Pick a chroma preset (Ice, Frost, …) first for best results.
    </p>
  {/if}

  <div class="dev-section-label">Glass — all tiers</div>
  <SettingsFieldGrid perRow={1}>
    <SettingsField label="Link pane header">
      <label class="switch-hit">
        <span class="switch">
          <input type="checkbox" bind:checked={linkPane} />
          <span class="switch-track"></span>
        </span>
      </label>
    </SettingsField>
    <SettingsField label="Link edge + highlight">
      <label class="switch-hit">
        <span class="switch">
          <input type="checkbox" bind:checked={linkChrome} />
          <span class="switch-track"></span>
        </span>
      </label>
    </SettingsField>
  </SettingsFieldGrid>
  <SettingsFieldGrid perRow={3}>
    <SettingsField label="Blur">
      <DecimalStepper
        value={prefs.material.blur}
        min={2}
        max={40}
        step={2}
        format={(n) => `${Math.round(n)}px`}
        editable
        ariaLabel="Glass blur"
        onChange={(n) => patchMaterial('blur', n)}
        onManualChange={(n) => patchMaterial('blur', n)}
      />
    </SettingsField>
    <SettingsField label="Saturation">
      <DecimalStepper
        value={prefs.material.saturation}
        min={1}
        max={2}
        step={0.05}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Glass saturation"
        onChange={(n) => patchMaterial('saturation', n)}
        onManualChange={(n) => patchMaterial('saturation', n)}
      />
    </SettingsField>
    <SettingsField label="Pane fill">
      <DecimalStepper
        value={prefs.material.paneBg}
        min={0}
        max={0.95}
        step={0.01}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Pane fill opacity"
        onChange={(n) => patchMaterial('paneBg', n)}
        onManualChange={(n) => patchMaterial('paneBg', n)}
      />
    </SettingsField>
    <SettingsField label="Pane header">
      <DecimalStepper
        value={prefs.material.paneHeader}
        min={0}
        max={1}
        step={0.01}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Pane header opacity"
        onChange={(n) => {
          linkPane = false
          patchMaterial('paneHeader', n)
        }}
        onManualChange={(n) => {
          linkPane = false
          patchMaterial('paneHeader', n)
        }}
      />
    </SettingsField>
    <SettingsField label="Border">
      <DecimalStepper
        value={prefs.material.border}
        min={0}
        max={0.65}
        step={0.01}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Glass border opacity"
        onChange={(n) => patchMaterial('border', n)}
        onManualChange={(n) => patchMaterial('border', n)}
      />
    </SettingsField>
    <SettingsField label="Edge tint">
      <DecimalStepper
        value={prefs.material.edge}
        min={0}
        max={0.55}
        step={0.01}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Glass edge opacity"
        onChange={(n) => {
          linkChrome = false
          patchMaterial('edge', n)
        }}
        onManualChange={(n) => {
          linkChrome = false
          patchMaterial('edge', n)
        }}
      />
    </SettingsField>
    <SettingsField label="Highlight">
      <DecimalStepper
        value={prefs.material.highlight}
        min={0}
        max={0.75}
        step={0.01}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Glass highlight opacity"
        onChange={(n) => {
          linkChrome = false
          patchMaterial('highlight', n)
        }}
        onManualChange={(n) => {
          linkChrome = false
          patchMaterial('highlight', n)
        }}
      />
    </SettingsField>
    <SettingsField label="Veil tint">
      <DecimalStepper
        value={prefs.material.veilStrength}
        min={0}
        max={1}
        step={0.01}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Veil tint strength"
        onChange={(n) => patchMaterial('veilStrength', n)}
        onManualChange={(n) => patchMaterial('veilStrength', n)}
      />
    </SettingsField>
    <SettingsField label="Ice depth">
      <DecimalStepper
        value={prefs.chromaDerive.iceDepth}
        min={-1}
        max={1}
        step={0.05}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Ice surface depth"
        onChange={(n) => patchChromaIceDepth(n)}
        onManualChange={(n) => patchChromaIceDepth(n)}
      />
    </SettingsField>
    <SettingsField label="Rink glow">
      <DecimalStepper
        value={prefs.chromaDerive.rinkGlowStrength ?? 1}
        min={0}
        max={1}
        step={0.05}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Rink surface glow strength"
        onChange={(n) => patchChromaRinkGlow(n)}
        onManualChange={(n) => patchChromaRinkGlow(n)}
      />
    </SettingsField>
    {#if showPaneGlow}
      <SettingsField label="Pane glow">
        <DecimalStepper
          value={prefs.material.glowStrength}
          min={0}
          max={1}
          step={0.05}
          format={(n) => n.toFixed(2)}
          editable
          ariaLabel="Pane glow strength"
          onChange={(n) => patchMaterial('glowStrength', n)}
          onManualChange={(n) => patchMaterial('glowStrength', n)}
        />
      </SettingsField>
    {/if}
  </SettingsFieldGrid>

  <div class="dev-subsection">
    <div class="dev-section-label">Elevation</div>
    <div class="design-segment-control segment-control--fit" role="group" aria-label="Elevation style">
      {#each ELEVATION_OPTIONS as opt (opt.id)}
        <button
          type="button"
          class="design-segment-btn"
          class:active={prefs.material.elevationStyle === opt.id}
          onclick={() => setElevationStyle(opt.id)}
        >
          {opt.label}
        </button>
      {/each}
    </div>
  </div>

  <div class="dev-section-label">Gradient strategy</div>
  <div class="dev-subsection">
    <div class="design-segment-control segment-control--fit" role="group" aria-label="Gradient kind">
      {#each GRADIENT_OPTIONS as opt (opt.id)}
        <button
          type="button"
          class="design-segment-btn"
          class:active={gradientKind === opt.id}
          onclick={() => setGradientKind(opt.id)}
        >
          {opt.label}
        </button>
      {/each}
    </div>
  </div>

  <div class="dev-section-label">Pane border</div>
  <div class="dev-subsection">
    <div class="design-segment-control segment-control--fit" role="group" aria-label="Pane border kind">
      {#each PANE_BORDER_OPTIONS as opt (opt.id)}
        <button
          type="button"
          class="design-segment-btn"
          class:active={paneBorderKind === opt.id}
          onclick={() => setPaneKind(opt.id)}
        >
          {opt.label}
        </button>
      {/each}
    </div>
    <p class="dev-hint">Studio floating panes only — library list rows keep their own glass.</p>
  </div>

  {#if gradientKind === 'metalSweep'}
    <div class="dev-subsection dev-subsection--params">
      <div class="dev-section-label">Metal sweep</div>
      <SettingsFieldGrid perRow={3}>
        <SettingsField label="ΔL sweep">
          <DecimalStepper
            value={prefs.material.gradient.deltaL ?? 0.4}
            min={0}
            max={1}
            step={0.05}
            format={(n) => n.toFixed(2)}
            editable
            ariaLabel="Metal gradient delta L"
            onChange={(n) => patchGradient({ deltaL: n })}
            onManualChange={(n) => patchGradient({ deltaL: n })}
          />
        </SettingsField>
        <SettingsField label="Chroma">
          <DecimalStepper
            value={prefs.material.gradient.chroma ?? 0.035}
            min={0}
            max={0.12}
            step={0.005}
            format={(n) => n.toFixed(3)}
            editable
            ariaLabel="Metal gradient chroma"
            onChange={(n) => patchGradient({ chroma: n })}
            onManualChange={(n) => patchGradient({ chroma: n })}
          />
        </SettingsField>
        <SettingsField label="Stops">
          <DecimalStepper
            value={prefs.material.gradient.stops ?? 7}
            min={3}
            max={12}
            step={1}
            format={(n) => String(Math.round(n))}
            editable
            ariaLabel="Metal gradient stops"
            onChange={(n) => patchGradient({ stops: Math.round(n) })}
            onManualChange={(n) => patchGradient({ stops: Math.round(n) })}
          />
        </SettingsField>
      </SettingsFieldGrid>
    </div>
  {:else if gradientKind === 'iridescent'}
    <div class="dev-subsection dev-subsection--params">
      <div class="dev-section-label">Iridescent</div>
      <SettingsFieldGrid perRow={3}>
        <SettingsField label="Chroma peak">
          <DecimalStepper
            value={prefs.material.gradient.chromaPeak ?? 0.18}
            min={0}
            max={0.35}
            step={0.01}
            format={(n) => n.toFixed(2)}
            editable
            ariaLabel="Iridescent chroma peak"
            onChange={(n) => patchGradient({ chromaPeak: n })}
            onManualChange={(n) => patchGradient({ chromaPeak: n })}
          />
        </SettingsField>
        <SettingsField label="ΔHue">
          <DecimalStepper
            value={prefs.material.gradient.deltaH ?? 90}
            min={30}
            max={150}
            step={5}
            format={(n) => `${Math.round(n)}°`}
            editable
            ariaLabel="Iridescent delta hue"
            onChange={(n) => patchGradient({ deltaH: n })}
            onManualChange={(n) => patchGradient({ deltaH: n })}
          />
        </SettingsField>
        <SettingsField label="Stops">
          <DecimalStepper
            value={prefs.material.gradient.stops ?? 6}
            min={3}
            max={10}
            step={1}
            format={(n) => String(Math.round(n))}
            editable
            ariaLabel="Iridescent gradient stops"
            onChange={(n) => patchGradient({ stops: Math.round(n) })}
            onManualChange={(n) => patchGradient({ stops: Math.round(n) })}
          />
        </SettingsField>
      </SettingsFieldGrid>
    </div>
  {/if}

  <div class="dev-section-label">Chrome / header passes (specular, rim, grain)</div>
  <SettingsFieldGrid perRow={3}>
    <SettingsField label="Grain">
      <DecimalStepper
        value={prefs.material.grain.strength}
        min={0}
        max={0.15}
        step={0.01}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Grain strength"
        onChange={(n) => patchGrain('strength', n)}
        onManualChange={(n) => patchGrain('strength', n)}
      />
    </SettingsField>
    <SettingsField label="Scale">
      <DecimalStepper
        value={prefs.material.grain.scale}
        min={0.5}
        max={2}
        step={0.1}
        format={(n) => n.toFixed(1)}
        editable
        ariaLabel="Grain scale"
        onChange={(n) => patchGrain('scale', n)}
        onManualChange={(n) => patchGrain('scale', n)}
      />
    </SettingsField>
    <SettingsField label="Specular">
      <DecimalStepper
        value={prefs.material.specular.strength}
        min={0}
        max={1}
        step={0.05}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Specular strength"
        onChange={(n) => patchSpecular('strength', n)}
        onManualChange={(n) => patchSpecular('strength', n)}
      />
    </SettingsField>
    <SettingsField label="Spec hard">
      <DecimalStepper
        value={prefs.material.specular.hardness}
        min={0}
        max={1}
        step={0.05}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Specular hardness"
        onChange={(n) => patchSpecular('hardness', n)}
        onManualChange={(n) => patchSpecular('hardness', n)}
      />
    </SettingsField>
    <SettingsField label="Edge rim">
      <DecimalStepper
        value={prefs.material.edgeRim.strength}
        min={0}
        max={1}
        step={0.05}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Edge rim strength"
        onChange={(n) => patchEdgeRim('strength', n)}
        onManualChange={(n) => patchEdgeRim('strength', n)}
      />
    </SettingsField>
  </SettingsFieldGrid>

  <div class="dev-subsection">
    <div class="dev-section-label">Rim side</div>
    <div class="design-segment-control segment-control--fit" role="group" aria-label="Edge rim side">
      {#each EDGE_RIM_OPTIONS as opt (opt.id)}
        <button
          type="button"
          class="design-segment-btn"
          class:active={prefs.material.edgeRim.side === opt.id}
          onclick={() => setEdgeRimSide(opt.id)}
        >
          {opt.label}
        </button>
      {/each}
    </div>
  </div>

  <div class="dev-section-label">Motion (runtime vars)</div>
  <SettingsFieldGrid perRow={3}>
    <SettingsField label="Pointer">
      <DecimalStepper
        value={prefs.material.pointer.influence}
        min={0}
        max={1}
        step={0.05}
        format={(n) => n.toFixed(2)}
        editable
        ariaLabel="Pointer influence"
        onChange={(n) => patchPointer('influence', n)}
        onManualChange={(n) => patchPointer('influence', n)}
      />
    </SettingsField>
    <SettingsField label="Amb speed">
      <DecimalStepper
        value={prefs.material.ambient.speed}
        min={0}
        max={0.08}
        step={0.005}
        format={(n) => n.toFixed(3)}
        editable
        ariaLabel="Ambient drift speed"
        onChange={(n) => patchAmbient('speed', n)}
        onManualChange={(n) => patchAmbient('speed', n)}
      />
    </SettingsField>
    <SettingsField label="Amb °">
      <DecimalStepper
        value={prefs.material.ambient.amplitude}
        min={0}
        max={45}
        step={1}
        format={(n) => `${Math.round(n)}°`}
        editable
        ariaLabel="Ambient drift amplitude"
        onChange={(n) => patchAmbient('amplitude', n)}
        onManualChange={(n) => patchAmbient('amplitude', n)}
      />
    </SettingsField>
  </SettingsFieldGrid>

  <div class="dev-subsection">
    <div class="dev-section-label">Pointer axis</div>
    <div class="design-segment-control segment-control--fit" role="group" aria-label="Pointer axis">
      {#each POINTER_AXIS_OPTIONS as opt (opt.id)}
        <button
          type="button"
          class="design-segment-btn"
          class:active={prefs.material.pointer.axis === opt.id}
          onclick={() => setPointerAxis(opt.id)}
        >
          {opt.label}
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  .dev-panel {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 8px;
  }
  .dev-section-label {
    font-size: var(--type-micro);
    font-weight: 600;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .dev-error {
    font-size: var(--type-caption);
    color: var(--fail);
    margin: 0;
  }
  .dev-hint {
    font-size: var(--type-caption);
    color: var(--edge);
    line-height: 1.4;
    margin: 0;
  }
  .dev-subsection {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .dev-subsection--params {
    margin-top: 4px;
  }
  .dev-panel :global(.field-grid) {
    grid-template-columns: repeat(
      var(--field-grid-per-row, 3),
      6.25rem minmax(4rem, 6.25rem)
    );
  }
  .switch-hit {
    cursor: pointer;
    display: flex;
    margin: 0;
  }
</style>
