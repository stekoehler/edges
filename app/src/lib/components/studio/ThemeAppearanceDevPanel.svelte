<script lang="ts">
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import ThemePresetChips from './ThemePresetChips.svelte'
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
  import type { GradientKind, Material as MaterialType } from '../../theme/material'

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
  }

  let { prefs }: Props = $props()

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
  const wipPresets = $derived(devWipPresets(prefs.mode))
  const archivedPresets = $derived(devArchivedPresets(prefs.mode))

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
</script>

<div class="dev-panel">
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

  <div class="dev-section-label">Archived themes</div>
  <p class="dev-hint">Material comparison lab — not in coach Appearance.</p>
  <ThemePresetChips
    chips={archivedPresets.map((p) => ({ id: p.id, label: p.label, description: p.description }))}
    activeId={prefs.presetId}
    ariaLabel="Archived themes"
    onSelect={(id) => applyThemePreset(id, { allowArchived: true })}
  />

  <div class="dev-section-label">WIP themes</div>
  <ThemePresetChips
    chips={wipPresets.map((p) => ({ id: p.id, label: p.label, description: p.description }))}
    activeId={prefs.presetId}
    ariaLabel="WIP themes"
    onSelect={(id) => applyThemePreset(id, { allowWip: true })}
  />

  <div class="dev-section-label">Material presets (strategy)</div>
  <ThemePresetChips
    chips={MATERIAL_PRESETS.map((p) => ({ id: p.id, label: p.label, description: p.description }))}
    activeId={prefs.materialId}
    ariaLabel="Material presets"
    onSelect={(id) => applyMaterialPreset(id)}
  />
  {#if prefs.material.gradient.kind === 'iridescent'}
    <p class="dev-hint">
      Iridescent layers on your chroma theme — frosted glass underneath, spectral sheen on panes and accents.
      Pick a chroma preset (Ice, Frost, …) first for best results.
    </p>
  {/if}

  <div class="dev-section-label">Glass — all tiers</div>
  <label class="toggle-row link-toggle">
    <span class="switch">
      <input type="checkbox" bind:checked={linkPane} />
      <span class="switch-track"></span>
    </span>
    <span class="toggle-label">Link pane header to fill</span>
  </label>
  <label class="toggle-row link-toggle">
    <span class="switch">
      <input type="checkbox" bind:checked={linkChrome} />
      <span class="switch-track"></span>
    </span>
    <span class="toggle-label">Link edge and highlight to border</span>
  </label>
  <div class="glass-grid">
    <label class="mini-field">
      <span>Blur</span>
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
    </label>
    <label class="mini-field">
      <span>Saturation</span>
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
    </label>
    <label class="mini-field">
      <span>Pane fill</span>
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
    </label>
    <label class="mini-field">
      <span>Pane header</span>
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
    </label>
    <label class="mini-field">
      <span>Border</span>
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
    </label>
    <label class="mini-field">
      <span>Edge tint</span>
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
    </label>
    <label class="mini-field">
      <span>Highlight</span>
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
    </label>
    <label class="mini-field">
      <span>Veil tint</span>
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
    </label>
    <label class="mini-field">
      <span>Ice surface depth</span>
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
    </label>
    <label class="mini-field">
      <span>Rink glow</span>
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
    </label>
    {#if showPaneGlow}
      <label class="mini-field">
        <span>Pane glow</span>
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
      </label>
    {/if}
    <div class="glass-field-wide">
      <span class="mini-label">Elevation</span>
      <div class="tri-pane-toggle design-segment-control" role="group" aria-label="Elevation style">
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
  </div>

  <div class="dev-section-label">Gradient strategy</div>
  <div class="glass-grid">
    <div class="glass-field-wide">
      <span class="mini-label">Kind</span>
      <div class="tri-pane-toggle design-segment-control" role="group" aria-label="Gradient kind">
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
    {#if gradientKind === 'metalSweep'}
      <label class="mini-field">
        <span>ΔL sweep</span>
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
      </label>
      <label class="mini-field">
        <span>Chroma</span>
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
      </label>
      <label class="mini-field">
        <span>Stops</span>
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
      </label>
    {:else if gradientKind === 'iridescent'}
      <label class="mini-field">
        <span>Chroma peak</span>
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
      </label>
      <label class="mini-field">
        <span>ΔHue</span>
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
      </label>
      <label class="mini-field">
        <span>Stops</span>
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
      </label>
    {/if}
  </div>

  <div class="dev-section-label">Chrome / header passes (specular, rim, grain)</div>
  <div class="glass-grid">
    <label class="mini-field">
      <span>Grain strength</span>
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
    </label>
    <label class="mini-field">
      <span>Grain scale</span>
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
    </label>
    <label class="mini-field">
      <span>Specular</span>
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
    </label>
    <label class="mini-field">
      <span>Specular hard</span>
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
    </label>
    <label class="mini-field">
      <span>Edge rim</span>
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
    </label>
    <div class="glass-field-wide">
      <span class="mini-label">Rim side</span>
      <div class="tri-pane-toggle design-segment-control" role="group" aria-label="Edge rim side">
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
  </div>

  <div class="dev-section-label">Motion (runtime vars)</div>
  <div class="glass-grid">
    <label class="mini-field">
      <span>Pointer</span>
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
    </label>
    <div class="glass-field-wide">
      <span class="mini-label">Pointer axis</span>
      <div class="tri-pane-toggle design-segment-control" role="group" aria-label="Pointer axis">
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
    <label class="mini-field">
      <span>Ambient speed</span>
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
    </label>
    <label class="mini-field">
      <span>Ambient °</span>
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
    </label>
  </div>
</div>

<style>
  .dev-panel {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 8px;
  }
  .authoring-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .dev-section-label {
    font-size: 8px;
    font-weight: 600;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
  }
  .dev-error {
    font-size: 9px;
    color: var(--fail);
    margin: 0;
  }
  .dev-hint {
    font-size: 9px;
    color: var(--edge);
    line-height: 1.4;
    margin: 0;
  }
  .glass-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .glass-field-wide {
    grid-column: 1 / -1;
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }
  .mini-field {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
    min-width: 0;
  }
  .mini-label {
    font-size: 9px;
    color: var(--edge);
  }
  .mini-field :global(.decimal-stepper) {
    width: 100%;
  }
  .link-toggle {
    margin: 0;
  }
  .toggle-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 10px;
    font-size: 10px;
    color: var(--ink);
    cursor: pointer;
  }
  .toggle-label {
    line-height: 1.3;
  }
</style>
