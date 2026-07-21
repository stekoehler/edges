<script lang="ts">
  import { get } from 'svelte/store'
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import {
    applyThemePreset,
    DEFAULT_THEME_INPUT,
    defaultDeriveForPreset,
    normalizeHexInput,
    resetStudioThemePrefs,
    setStudioThemeMode,
    setStudioThemePrefs,
    studioTheme,
    studioThemeIsCustom,
    THEME_PRESETS,
    type StudioThemePrefs,
  } from '../../studio/studioTheme'
  import { matchThemePreset } from '../../theme/themePresets'
  import type {
    ElevationStyle,
    ThemeAnchors,
    ThemeGlassConfig,
    ThemeMode,
    ThemeSystemColors,
  } from '../../theme/types'

  type AnchorKey = keyof ThemeAnchors
  type GlassKey = keyof ThemeGlassConfig
  type SystemKey = keyof ThemeSystemColors

  const PROGRAM_ROWS: { key: AnchorKey; label: string }[] = [
    { key: 'surface', label: 'Ice' },
    { key: 'ink', label: 'Text' },
    { key: 'slate', label: 'Neutral' },
    { key: 'elements', label: 'Elements' },
    { key: 'path', label: 'Blade' },
    { key: 'annotations', label: 'Notes' },
  ]

  const CHROME_SWATCHES: (
    | { kind: 'anchor'; key: AnchorKey; label: string }
    | { kind: 'system'; key: SystemKey; label: string }
  )[] = [
    { kind: 'anchor', key: 'tint', label: 'UI tint' },
    { kind: 'anchor', key: 'chrome', label: 'UI accent' },
    { kind: 'system', key: 'warn', label: 'Warn' },
    { kind: 'system', key: 'success', label: 'Good' },
  ]

  const themePresets = $derived.by(() => {
    const ice = THEME_PRESETS.find((p) => p.id === 'ice')
    const rest = THEME_PRESETS.filter((p) => p.id !== 'ice').sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }),
    )
    return ice ? [ice, ...rest] : rest
  })

  function presetChipLabel(id: string, label: string): string {
    return id === 'ice' ? 'Ice (default)' : label
  }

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

  let prefs = $state<StudioThemePrefs>({
    anchors: { ...DEFAULT_THEME_INPUT.anchors },
    glass: { ...DEFAULT_THEME_INPUT.glass },
    system: {
      warn: DEFAULT_THEME_INPUT.status.warn,
      success: DEFAULT_THEME_INPUT.status.successText,
    },
    mode: 'light',
    derive: defaultDeriveForPreset('ice', 'light'),
    presetId: 'ice',
  })
  let linkPane = $state(true)
  let linkChrome = $state(true)

  const showPaneGlow = $derived(
    prefs.mode === 'dark' || prefs.derive.elevationStyle === 'glow',
  )

  studioTheme.subscribe((state) => {
    prefs = {
      anchors: { ...state.prefs.anchors },
      glass: { ...state.prefs.glass },
      system: { ...state.prefs.system },
      mode: state.prefs.mode,
      derive: { ...state.prefs.derive },
      presetId: state.prefs.presetId,
    }
  })

  const activePresetId = $derived(
    prefs.presetId ?? matchThemePreset(prefs.anchors, prefs.glass, prefs.system, prefs.mode)?.id ?? null,
  )
  const isCustom = $derived(studioThemeIsCustom())

  function patchAnchor(key: AnchorKey, hex: string) {
    const normalized = normalizeHexInput(hex)
    if (!normalized) return
    const current = get(studioTheme).prefs.anchors
    setStudioThemePrefs({ anchors: { ...current, [key]: normalized }, presetId: null })
  }

  function patchSystem(key: SystemKey, hex: string) {
    const normalized = normalizeHexInput(hex)
    if (!normalized) return
    const current = get(studioTheme).prefs.system
    setStudioThemePrefs({ system: { ...current, [key]: normalized }, presetId: null })
  }

  function roundGlass(n: number): number {
    return Math.round(n * 100) / 100
  }

  function patchGlass(key: GlassKey, value: number) {
    const glass = { ...prefs.glass, [key]: value }
    if (linkPane && key === 'paneBg') {
      glass.paneHeader = roundGlass(Math.min(1, value * PANE_HEADER_RATIO))
    }
    if (linkChrome && key === 'border') {
      glass.edge = roundGlass(Math.min(1, value * CHROME_EDGE_RATIO))
      glass.highlight = roundGlass(Math.min(1, value * CHROME_HIGHLIGHT_RATIO))
    }
    setStudioThemePrefs({ glass, presetId: null })
  }

  function setMode(mode: ThemeMode) {
    setStudioThemeMode(mode)
  }

  function patchDerive(key: 'veilStrength' | 'iceDepth' | 'glowStrength', value: number) {
    setStudioThemePrefs({ derive: { ...prefs.derive, [key]: value }, presetId: null })
  }

  function setElevationStyle(style: ElevationStyle) {
    setStudioThemePrefs({ derive: { ...prefs.derive, elevationStyle: style }, presetId: null })
  }
</script>

<div class="appearance">
  <div class="appearance-mode" role="group" aria-label="Appearance mode">
    <div class="tri-pane-toggle design-segment-control mode-toggle">
      <button
        type="button"
        class="design-segment-btn"
        class:active={prefs.mode === 'light'}
        onclick={() => setMode('light')}
      >
        Light
      </button>
      <button
        type="button"
        class="design-segment-btn"
        class:active={prefs.mode === 'dark'}
        onclick={() => setMode('dark')}
      >
        Dark
      </button>
    </div>
  </div>

  <p class="config-note">
    Program identity vs studio chrome. Warn covers Clear and caution; Good covers Stage and Save.
  </p>

  <div class="preset-section">
    <div class="preset-section-label">Themes</div>
    <div class="preset-chips" role="listbox" aria-label="Theme presets">
      {#each themePresets as preset (preset.id)}
        <button
          type="button"
          class="preset-chip"
          class:current={activePresetId === preset.id}
          title={preset.description ?? preset.label}
          onclick={() => applyThemePreset(preset.id)}
        >
          {presetChipLabel(preset.id, preset.label)}
        </button>
      {/each}
    </div>
  </div>

  <section class="meta-group">
    <div class="meta-heading">Program</div>
    <div class="swatch-grid" role="group" aria-label="Program colors">
      {#each PROGRAM_ROWS as row (row.key)}
        <label class="swatch-cell" title="{row.label} · {prefs.anchors[row.key]}">
          <input
            type="color"
            class="color-swatch"
            value={prefs.anchors[row.key]}
            aria-label="{row.label}"
            oninput={(e) => patchAnchor(row.key, (e.target as HTMLInputElement).value)}
          />
          <span class="swatch-label">{row.label}</span>
        </label>
      {/each}
    </div>
  </section>

  <section class="meta-group">
    <div class="meta-heading">Studio chrome</div>
    <div class="swatch-grid" role="group" aria-label="Studio chrome colors">
      {#each CHROME_SWATCHES as row (row.kind === 'anchor' ? row.key : row.key)}
        {#if row.kind === 'anchor'}
          <label class="swatch-cell" title="{row.label} · {prefs.anchors[row.key]}">
            <input
              type="color"
              class="color-swatch"
              value={prefs.anchors[row.key]}
              aria-label="{row.label}"
              oninput={(e) => patchAnchor(row.key, (e.target as HTMLInputElement).value)}
            />
            <span class="swatch-label">{row.label}</span>
          </label>
        {:else}
          <label class="swatch-cell" title="{row.label} · {prefs.system[row.key]}">
            <input
              type="color"
              class="color-swatch"
              value={prefs.system[row.key]}
              aria-label="{row.label}"
              oninput={(e) => patchSystem(row.key, (e.target as HTMLInputElement).value)}
            />
            <span class="swatch-label">{row.label}</span>
          </label>
        {/if}
      {/each}
    </div>

    <div class="label-section">Glass</div>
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
          value={prefs.glass.blur}
          min={2}
          max={40}
          step={2}
          format={(n) => `${Math.round(n)}px`}
          editable
          ariaLabel="Glass blur"
          onChange={(n) => patchGlass('blur', n)}
          onManualChange={(n) => patchGlass('blur', n)}
        />
      </label>
      <label class="mini-field">
        <span>Saturation</span>
        <DecimalStepper
          value={prefs.glass.saturation}
          min={1}
          max={2}
          step={0.05}
          format={(n) => n.toFixed(2)}
          editable
          ariaLabel="Glass saturation"
          onChange={(n) => patchGlass('saturation', n)}
          onManualChange={(n) => patchGlass('saturation', n)}
        />
      </label>
      <label class="mini-field">
        <span>Pane fill</span>
        <DecimalStepper
          value={prefs.glass.paneBg}
          min={0}
          max={0.95}
          step={0.01}
          format={(n) => n.toFixed(2)}
          editable
          ariaLabel="Pane fill opacity"
          onChange={(n) => patchGlass('paneBg', n)}
          onManualChange={(n) => patchGlass('paneBg', n)}
        />
      </label>
      <label class="mini-field">
        <span>Pane header</span>
        <DecimalStepper
          value={prefs.glass.paneHeader}
          min={0}
          max={1}
          step={0.01}
          format={(n) => n.toFixed(2)}
          editable
          ariaLabel="Pane header opacity"
          onChange={(n) => {
            linkPane = false
            patchGlass('paneHeader', n)
          }}
          onManualChange={(n) => {
            linkPane = false
            patchGlass('paneHeader', n)
          }}
        />
      </label>
      <label class="mini-field">
        <span>Border</span>
        <DecimalStepper
          value={prefs.glass.border}
          min={0}
          max={0.65}
          step={0.01}
          format={(n) => n.toFixed(2)}
          editable
          ariaLabel="Glass border opacity"
          onChange={(n) => patchGlass('border', n)}
          onManualChange={(n) => patchGlass('border', n)}
        />
      </label>
      <label class="mini-field">
        <span>Edge tint</span>
        <DecimalStepper
          value={prefs.glass.edge}
          min={0}
          max={0.55}
          step={0.01}
          format={(n) => n.toFixed(2)}
          editable
          ariaLabel="Glass edge opacity"
          onChange={(n) => {
            linkChrome = false
            patchGlass('edge', n)
          }}
          onManualChange={(n) => {
            linkChrome = false
            patchGlass('edge', n)
          }}
        />
      </label>
      <label class="mini-field">
        <span>Highlight</span>
        <DecimalStepper
          value={prefs.glass.highlight}
          min={0}
          max={0.75}
          step={0.01}
          format={(n) => n.toFixed(2)}
          editable
          ariaLabel="Glass highlight opacity"
          onChange={(n) => {
            linkChrome = false
            patchGlass('highlight', n)
          }}
          onManualChange={(n) => {
            linkChrome = false
            patchGlass('highlight', n)
          }}
        />
      </label>
      <label class="mini-field">
        <span>Veil tint</span>
        <DecimalStepper
          value={prefs.derive.veilStrength}
          min={0}
          max={1}
          step={0.01}
          format={(n) => n.toFixed(2)}
          editable
          ariaLabel="Veil tint strength"
          onChange={(n) => patchDerive('veilStrength', n)}
          onManualChange={(n) => patchDerive('veilStrength', n)}
        />
      </label>
      <label class="mini-field">
        <span>Ice surface depth</span>
        <DecimalStepper
          value={prefs.derive.iceDepth}
          min={-1}
          max={1}
          step={0.05}
          format={(n) => n.toFixed(2)}
          editable
          ariaLabel="Ice surface depth"
          onChange={(n) => patchDerive('iceDepth', n)}
          onManualChange={(n) => patchDerive('iceDepth', n)}
        />
      </label>
      {#if showPaneGlow}
        <label class="mini-field">
          <span>Pane glow</span>
          <DecimalStepper
            value={prefs.derive.glowStrength}
            min={0}
            max={1}
            step={0.05}
            format={(n) => n.toFixed(2)}
            editable
            ariaLabel="Pane glow strength"
            onChange={(n) => patchDerive('glowStrength', n)}
            onManualChange={(n) => patchDerive('glowStrength', n)}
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
              class:active={prefs.derive.elevationStyle === opt.id}
              onclick={() => setElevationStyle(opt.id)}
            >
              {opt.label}
            </button>
          {/each}
        </div>
      </div>
    </div>

    <div class="actions">
      <button type="button" class="btn-secondary" disabled={!isCustom} onclick={resetStudioThemePrefs}>
        Reset to Ice
      </button>
    </div>
  </section>
</div>

<style>
  .appearance {
    min-width: 0;
    padding-top: 8px;
  }
  .appearance-mode {
    margin-bottom: 8px;
  }
  .mode-toggle {
    width: 100%;
  }
  .mode-toggle .design-segment-btn {
    flex: 1;
    min-width: 0;
  }
  .config-note {
    font-size: 9px;
    color: var(--edge);
    line-height: 1.4;
    margin: 0 0 4px;
  }
  .meta-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-top: 8px;
    margin-top: 8px;
    border-top: 1px solid var(--border-frost-light);
  }
  .meta-heading {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--ink);
  }
  .preset-section {
    margin-bottom: 4px;
  }
  .preset-section + .preset-section {
    margin-top: 0;
  }
  .preset-section-label {
    font-size: 8px;
    font-weight: 600;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
    margin-bottom: 4px;
  }
  .preset-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .preset-chip {
    height: var(--control-height-chip);
    padding: 0 8px;
    font-size: 9px;
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    background: var(--surface-input);
    color: var(--ink);
    cursor: pointer;
    font-family: inherit;
  }
  .preset-chip:hover {
    background: var(--surface-accent-soft);
  }
  .preset-chip.current {
    border-color: var(--active-accent-border);
    background: var(--hover-accent-medium);
    font-weight: 600;
  }
  .swatch-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px 8px;
  }
  .swatch-cell {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 3px;
    min-width: 0;
    cursor: pointer;
  }
  .color-swatch {
    width: 100%;
    height: 26px;
    padding: 0;
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    cursor: pointer;
    background: transparent;
    box-sizing: border-box;
  }
  .swatch-label {
    font-size: 8px;
    line-height: 1.2;
    color: var(--edge);
    text-align: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
  .actions {
    margin-top: 4px;
  }
</style>
