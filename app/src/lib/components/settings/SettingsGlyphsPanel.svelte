<script lang="ts">
  import RinkGlyphMarker from '../studio/RinkGlyphMarker.svelte'
  import {
    GLYPH_KIND_LABELS,
    GLYPH_SHAPE_OPTIONS,
    GLYPH_SWATCHES,
    CANONICAL_GLYPH_SPECS,
    glyphPrefDiff,
    resolveGlyphSpec,
    type GlyphContainerShape,
    type GlyphPrefOverrides,
    type GlyphOutlineSelection,
    type GlyphSwatchId,
    type RinkGlyphKind,
  } from '../../studio/glyphRegistry'
  import {
    clearGlyphOverride,
    glyphGlow,
    glyphOutlineColorFromSelection,
    glyphOutlineEnabled,
    glyphOutlineSelection,
    glyphOverrides,
    glyphScale,
    setGlyphGlow,
    setGlyphOutlineSelection,
    setGlyphOverride,
    setGlyphScale,
  } from '../../preferences/glyphPrefs'
  import { glyphsSectionAtDefaults, resetPreferencesSection } from '../../preferences/reset'
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import SettingsSection from './SettingsSection.svelte'
  import {
    formatGlyphScale,
    GLYPH_SIZE_DEFAULT,
    GLYPH_SIZE_MAX,
    GLYPH_SIZE_MIN,
    GLYPH_SIZE_STEP,
  } from '../../studio/glyphs'
  import './settingsForm.css'

  const editableKinds: RinkGlyphKind[] = [
    'jump',
    'spin',
    'step',
    'expressive',
    'pose',
    'element',
    'annotation',
  ]

  let overrides = $state<GlyphPrefOverrides>({})
  let markerScale = $state(GLYPH_SIZE_DEFAULT)
  let markerOutlineSelection = $state<GlyphOutlineSelection>('none')
  let markerGlow = $state(true)

  $effect(() => {
    const unsubOverrides = glyphOverrides.subscribe((v) => {
      overrides = v
    })
    const unsubScale = glyphScale.subscribe((v) => {
      markerScale = v
    })
    const unsubOutline = glyphOutlineSelection.subscribe((v) => {
      markerOutlineSelection = v
    })
    const unsubGlow = glyphGlow.subscribe((v) => {
      markerGlow = v
    })
    return () => {
      unsubOverrides()
      unsubScale()
      unsubOutline()
      unsubGlow()
    }
  })

  const markerOutline = $derived(glyphOutlineEnabled(markerOutlineSelection))
  const markerOutlineColor = $derived(glyphOutlineColorFromSelection(markerOutlineSelection))

  const atDefaults = $derived(glyphsSectionAtDefaults())

  function commitResolved(kind: RinkGlyphKind, resolved: ReturnType<typeof resolveGlyphSpec>) {
    const diff = glyphPrefDiff(kind, resolved)
    if (!diff) clearGlyphOverride(kind)
    else setGlyphOverride(kind, diff)
  }

  function patchSpec(kind: RinkGlyphKind, patch: Partial<ReturnType<typeof resolveGlyphSpec>>) {
    const current = resolveGlyphSpec(kind, overrides)
    commitResolved(kind, { ...current, ...patch })
  }

  function onShapeChange(kind: RinkGlyphKind, shape: GlyphContainerShape) {
    patchSpec(kind, { shape })
  }

  function onSymbolChange(kind: RinkGlyphKind, raw: string) {
    patchSpec(kind, { symbol: raw || undefined })
  }

  function onShapeColorChange(kind: RinkGlyphKind, shapeColor: GlyphSwatchId) {
    patchSpec(kind, { shapeColor })
  }

  function onSymbolColorChange(kind: RinkGlyphKind, symbolColor: GlyphSwatchId) {
    patchSpec(kind, { symbolColor })
  }
</script>

<div class="settings-form glyphs-panel">
  <SettingsSection title="Rink markers">
    <div class="glyph-global-bar">
      <span class="glyph-bar-label">Marker size</span>
      <div class="glyph-bar-stepper">
        <DecimalStepper
          value={markerScale}
          min={GLYPH_SIZE_MIN}
          max={GLYPH_SIZE_MAX}
          step={GLYPH_SIZE_STEP}
          format={formatGlyphScale}
          ariaLabel="Rink marker size"
          onChange={setGlyphScale}
        />
      </div>
      <label class="glyph-bar-label" for="glyph-marker-outline">Marker outline</label>
      <select
        id="glyph-marker-outline"
        class="ui-select glyph-bar-control"
        value={markerOutlineSelection}
        aria-label="Rink marker outline"
        onchange={(e) =>
          setGlyphOutlineSelection(
            (e.currentTarget as HTMLSelectElement).value as GlyphOutlineSelection,
          )}
      >
        <option value="none">None</option>
        {#each GLYPH_SWATCHES as swatch (swatch.id)}
          <option value={swatch.id}>{swatch.label}</option>
        {/each}
      </select>
      <span class="glyph-bar-label">Marker glow</span>
      <label class="switch glyph-bar-toggle">
        <input
          type="checkbox"
          checked={markerGlow}
          aria-label="Rink marker glow"
          onchange={(e) => setGlyphGlow((e.currentTarget as HTMLInputElement).checked)}
        />
        <span class="switch-track"></span>
      </label>
    </div>
  </SettingsSection>

  <SettingsSection
    title="Rink marker shapes"
    description="Shape container + optional unicode symbol. Colors use theme swatches so markers follow Appearance."
  >
    <div class="glyph-table">
      <div class="glyph-table-head" aria-hidden="true">
        <span class="glyph-head-spacer"></span>
        <span class="glyph-head-label glyph-col-shape">Shape</span>
        <span class="glyph-head-label glyph-col-shape-color">Shape color</span>
        <span class="glyph-head-divider glyph-col-divider"></span>
        <span class="glyph-head-label glyph-col-symbol">Symbol</span>
        <span class="glyph-head-label glyph-col-symbol-color">Symbol color</span>
      </div>
      {#each editableKinds as kind (kind)}
        {@const spec = resolveGlyphSpec(kind, overrides)}
        <div class="glyph-table-row">
          <div class="glyph-lead-col">
            <span class="glyph-kind">{GLYPH_KIND_LABELS[kind]}</span>
            <div class="glyph-preview" aria-hidden="true">
              <svg viewBox="0 0 40 40" class="preview-svg">
                <RinkGlyphMarker
                  {spec}
                  x={20}
                  y={20}
                  scale={markerScale}
                  outline={markerOutline}
                  outlineColor={markerOutlineColor}
                  glow={markerGlow}
                />
              </svg>
            </div>
          </div>
          <select
            class="ui-select glyph-control glyph-col-shape"
            value={spec.shape}
            aria-label={`Shape for ${GLYPH_KIND_LABELS[kind]}`}
            onchange={(e) =>
              onShapeChange(kind, (e.currentTarget as HTMLSelectElement).value as GlyphContainerShape)}
          >
            {#each GLYPH_SHAPE_OPTIONS as option (option.id)}
              <option value={option.id}>{option.label}</option>
            {/each}
          </select>
          <select
            class="ui-select glyph-control glyph-col-shape-color"
            value={spec.shapeColor}
            aria-label={`Shape color for ${GLYPH_KIND_LABELS[kind]}`}
            onchange={(e) =>
              onShapeColorChange(kind, (e.currentTarget as HTMLSelectElement).value as GlyphSwatchId)}
          >
            {#each GLYPH_SWATCHES as swatch (swatch.id)}
              <option value={swatch.id}>{swatch.label}</option>
            {/each}
          </select>
          <div class="glyph-row-divider glyph-col-divider" aria-hidden="true"></div>
          <input
            class="glyph-char-input glyph-control glyph-col-symbol"
            type="text"
            maxlength={2}
            value={spec.symbol ?? ''}
            placeholder={CANONICAL_GLYPH_SPECS[kind].symbol ? 'optional' : '—'}
            aria-label={`Unicode symbol for ${GLYPH_KIND_LABELS[kind]}`}
            oninput={(e) => onSymbolChange(kind, (e.currentTarget as HTMLInputElement).value)}
          />
          <select
            class="ui-select glyph-control glyph-col-symbol-color"
            value={spec.symbolColor}
            aria-label={`Symbol color for ${GLYPH_KIND_LABELS[kind]}`}
            onchange={(e) =>
              onSymbolColorChange(kind, (e.currentTarget as HTMLSelectElement).value as GlyphSwatchId)}
          >
            {#each GLYPH_SWATCHES as swatch (swatch.id)}
              <option value={swatch.id}>{swatch.label}</option>
            {/each}
          </select>
        </div>
      {/each}
    </div>
  </SettingsSection>

  <div class="settings-actions">
    <button
      type="button"
      class="settings-reset-btn"
      disabled={atDefaults}
      onclick={() => resetPreferencesSection('glyphs')}
    >
      Reset Glyphs section
    </button>
  </div>
</div>

<style>
  .glyph-global-bar {
    display: grid;
    grid-template-columns:
      auto
      minmax(5rem, 5.75rem)
      auto
      minmax(5.5rem, 6.75rem)
      auto
      auto;
    gap: 6px 8px;
    align-items: center;
    width: fit-content;
    max-width: 100%;
  }

  .glyph-bar-label {
    font-size: 10px;
    color: var(--ink);
    line-height: 1.35;
    white-space: nowrap;
  }

  .glyph-bar-control {
    min-width: 0;
    width: 100%;
  }

  .glyph-bar-stepper {
    min-width: 0;
    width: 100%;
  }

  .glyph-bar-toggle {
    justify-self: start;
    cursor: pointer;
  }

  .glyph-table {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .glyph-table-head,
  .glyph-table-row {
    display: grid;
    grid-template-columns:
      52px
      minmax(4.75rem, 1fr)
      minmax(4.75rem, 1fr)
      1px
      minmax(2.75rem, 0.7fr)
      minmax(4.75rem, 1fr);
    column-gap: 8px;
    align-items: center;
  }

  .glyph-table-head {
    padding-bottom: 2px;
  }

  .glyph-head-spacer {
    grid-column: 1;
  }

  .glyph-head-label {
    font-size: 9px;
    color: var(--edge);
    line-height: 1.2;
    min-width: 0;
  }

  .glyph-head-divider,
  .glyph-row-divider {
    width: 1px;
    align-self: stretch;
    min-height: var(--control-height-input);
    background: var(--border-frost-medium);
    justify-self: center;
  }

  .glyph-table-row {
    padding-bottom: 8px;
    border-bottom: 1px solid var(--border-frost-medium);
  }

  .glyph-table-row:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  .glyph-lead-col {
    grid-column: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    align-self: center;
  }

  .glyph-kind {
    font-size: 9px;
    font-weight: 600;
    color: var(--ink);
    line-height: 1.2;
    text-align: center;
    width: 100%;
  }

  .glyph-preview {
    width: 44px;
    height: 44px;
    border-radius: var(--control-radius);
    background: var(--ice-surface);
    border: 1px solid var(--ice-shadow);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ice-deep) 55%, transparent);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .preview-svg {
    width: 40px;
    height: 40px;
    overflow: visible;
  }

  .glyph-col-shape {
    grid-column: 2;
  }

  .glyph-col-shape-color {
    grid-column: 3;
  }

  .glyph-col-divider {
    grid-column: 4;
  }

  .glyph-col-symbol {
    grid-column: 5;
  }

  .glyph-col-symbol-color {
    grid-column: 6;
  }

  .glyph-control {
    min-width: 0;
    width: 100%;
  }

  .glyph-char-input {
    box-sizing: border-box;
    height: var(--control-height-input);
    padding: 0 8px;
    border: 1px solid var(--border-frost);
    background: var(--surface-pane-muted);
    border-radius: var(--control-radius);
    font-size: 14px;
    font-family: inherit;
    color: var(--ink);
    text-align: center;
  }
</style>
