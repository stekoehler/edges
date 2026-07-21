<script lang="ts">
  import { get } from 'svelte/store'
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import {
    applyThemePreset,
    DEFAULT_THEME_INPUT,
    normalizeHexInput,
    resetStudioThemePrefs,
    setStudioThemePrefs,
    studioTheme,
    studioThemeIsCustom,
    THEME_PRESETS,
    THEME_SHIPPED_PRESETS,
    type StudioThemePrefs,
  } from '../../studio/studioTheme'
  import { matchThemePreset, type ThemePresetGroup } from '../../theme/themePresets'
  import type { ThemeAnchors, ThemeGlassConfig, ThemeSystemColors } from '../../theme/types'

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

  const PRESET_SECTIONS: { group: ThemePresetGroup; heading: string }[] = [
    { group: 'shipped', heading: 'Shipped' },
    { group: 'faithful', heading: 'Faithful to ice' },
    { group: 'adventurous', heading: 'Adventurous' },
  ]

  const presetsByGroup = $derived(
    Object.fromEntries(
      PRESET_SECTIONS.map(({ group }) => [
        group,
        THEME_PRESETS.filter((preset) => preset.group === group),
      ]),
    ) as Record<ThemePresetGroup, typeof THEME_PRESETS>,
  )

  const PANE_HEADER_RATIO = DEFAULT_THEME_INPUT.glass.paneHeader / DEFAULT_THEME_INPUT.glass.paneBg
  const CHROME_EDGE_RATIO = DEFAULT_THEME_INPUT.glass.edge / DEFAULT_THEME_INPUT.glass.border
  const CHROME_HIGHLIGHT_RATIO = DEFAULT_THEME_INPUT.glass.highlight / DEFAULT_THEME_INPUT.glass.border

  let prefs = $state<StudioThemePrefs>({
    anchors: { ...DEFAULT_THEME_INPUT.anchors },
    glass: { ...DEFAULT_THEME_INPUT.glass },
    system: {
      warn: DEFAULT_THEME_INPUT.status.warn,
      success: DEFAULT_THEME_INPUT.status.successText,
    },
  })
  let linkPane = $state(true)
  let linkChrome = $state(true)

  studioTheme.subscribe((state) => {
    prefs = {
      anchors: { ...state.prefs.anchors },
      glass: { ...state.prefs.glass },
      system: { ...state.prefs.system },
    }
  })

  const activePresetId = $derived(
    matchThemePreset(prefs.anchors, prefs.glass, prefs.system)?.id ?? null,
  )
  const isCustom = $derived(studioThemeIsCustom())

  function patchAnchor(key: AnchorKey, hex: string) {
    const normalized = normalizeHexInput(hex)
    if (!normalized) return
    const current = get(studioTheme).prefs.anchors
    setStudioThemePrefs({ anchors: { ...current, [key]: normalized } })
  }

  function patchSystem(key: SystemKey, hex: string) {
    const normalized = normalizeHexInput(hex)
    if (!normalized) return
    const current = get(studioTheme).prefs.system
    setStudioThemePrefs({ system: { ...current, [key]: normalized } })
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
    setStudioThemePrefs({ glass })
  }
</script>

<div class="appearance">
  <p class="config-note">
    Program identity vs studio chrome. Warn covers Clear and caution; Good covers Stage and Save.
  </p>

  {#each PRESET_SECTIONS as section (section.group)}
    {@const presets = presetsByGroup[section.group]}
    {#if presets.length > 0}
      <div class="preset-section">
        <div class="preset-section-label">{section.heading}</div>
        <div class="preset-chips" role="listbox" aria-label="{section.heading} theme presets">
          {#each presets as preset (preset.id)}
            <button
              type="button"
              class="preset-chip"
              class:current={activePresetId === preset.id}
              aria-selected={activePresetId === preset.id}
              title={preset.description ?? preset.label}
              onclick={() => applyThemePreset(preset.id)}
            >
              {preset.label}
            </button>
          {/each}
        </div>
      </div>
    {/if}
  {/each}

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
  .preset-section + .preset-section {
    margin-top: 8px;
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
  .mini-field {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
    min-width: 0;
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
