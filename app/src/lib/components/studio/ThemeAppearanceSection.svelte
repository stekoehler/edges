<script lang="ts">
  import { get } from 'svelte/store'
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import ThemePresetChips from './ThemePresetChips.svelte'
  import ThemeAppearanceDevPanel from './ThemeAppearanceDevPanel.svelte'
  import {
    applyThemePreset,
    DEFAULT_THEME_INPUT,
    defaultStudioThemePrefs,
    deleteUserTheme,
    loadUserThemes,
    matchThemePreset,
    normalizeHexInput,
    prefsEqual,
    resetStudioThemePrefs,
    saveUserAppearance,
    setStudioThemeMode,
    setStudioThemePrefs,
    studioTheme,
    studioThemeIsCustom,
    type StudioThemePrefs,
  } from '../../studio/studioTheme'
  import {
    THEME_PRESET_GROUP_LABELS,
    THEME_PRESET_GROUP_ORDER,
    THEME_PRESETS,
    type ThemePresetGroup,
  } from '../../theme/themePresets'
  import type { ThemeAnchors, ThemeMode, ThemeSystemColors } from '../../theme/types'
  import type { ThemeBundle } from '../../studio/userThemes'

  type AnchorKey = keyof ThemeAnchors
  type SystemKey = keyof ThemeSystemColors

  const APPEARANCE_DEV_KEY = 'edges.studio.appearanceDevOpen'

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

  const themePresetSections = $derived.by(() => {
    const ice = THEME_PRESETS.find((p) => p.id === 'ice')
    const sections: { group: ThemePresetGroup; label: string; presets: typeof THEME_PRESETS }[] = []
    for (const group of THEME_PRESET_GROUP_ORDER) {
      const presets = THEME_PRESETS.filter((p) => p.group === group && p.id !== 'ice').sort((a, b) =>
        a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }),
      )
      if (presets.length) {
        sections.push({ group, label: THEME_PRESET_GROUP_LABELS[group], presets })
      }
    }
    return { ice, sections }
  })

  let prefs = $state<StudioThemePrefs>(defaultStudioThemePrefs())

  let userThemes = $state<ThemeBundle[]>([])
  let saveOpen = $state(false)
  let saveName = $state('')
  let devOpen = $state(false)

  studioTheme.subscribe((state) => {
    prefs = {
      anchors: { ...state.prefs.anchors },
      material: { ...state.prefs.material, radius: { ...state.prefs.material.radius } },
      chromaDerive: { ...state.prefs.chromaDerive },
      system: { ...state.prefs.system },
      mode: state.prefs.mode,
      presetId: state.prefs.presetId,
      materialId: state.prefs.materialId,
    }
    userThemes = loadUserThemes()
  })

  $effect(() => {
    try {
      devOpen = localStorage.getItem(APPEARANCE_DEV_KEY) === '1'
    } catch {
      devOpen = false
    }
  })

  function toggleDev() {
    devOpen = !devOpen
    try {
      localStorage.setItem(APPEARANCE_DEV_KEY, devOpen ? '1' : '0')
    } catch {
      /* ignore */
    }
  }

  const activePresetId = $derived(
    prefs.presetId ?? matchThemePreset(prefs.anchors, prefs.material, prefs.system, prefs.mode)?.id ?? null,
  )
  const isCustom = $derived(studioThemeIsCustom())
  const activeUserThemeId = $derived(
    userThemes.find((b) => prefsEqual(b.prefs, prefs))?.id ?? null,
  )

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

  function setMode(mode: ThemeMode) {
    setStudioThemeMode(mode)
  }

  function patchWindowRadius(value: number) {
    setStudioThemePrefs({
      material: {
        ...prefs.material,
        radius: { ...prefs.material.radius, window: value },
      },
    })
  }

  function patchControlRadius(value: number) {
    setStudioThemePrefs({
      material: {
        ...prefs.material,
        radius: { ...prefs.material.radius, control: value },
      },
    })
  }

  function applyUserTheme(bundle: ThemeBundle) {
    setStudioThemePrefs({ ...bundle.prefs })
  }

  function handleSave() {
    const label = saveName.trim()
    if (!label) return
    saveUserAppearance(label, get(studioTheme).prefs)
    saveName = ''
    saveOpen = false
    userThemes = loadUserThemes()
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
    Clear and Delete use status error red; Warn is caution only; Good covers Stage and Save.
    Showcase presets bundle chroma + material (iridescent / liquid metal).
  </p>

  <div class="preset-section">
    {#if themePresetSections.ice}
      {@const icePreset = themePresetSections.ice}
      <div class="preset-section-label">Default</div>
      <ThemePresetChips
        chips={[{ id: icePreset.id, label: 'Ice (default)', description: icePreset.description }]}
        activeId={activePresetId}
        ariaLabel="Default theme"
        onSelect={(id) => applyThemePreset(id)}
      />
    {/if}
    {#each themePresetSections.sections as section (section.group)}
      <div class="preset-section-label">{section.label}</div>
      <ThemePresetChips
        chips={section.presets.map((p) => ({ id: p.id, label: p.label, description: p.description }))}
        activeId={activePresetId}
        ariaLabel="{section.label} themes"
        onSelect={(id) => applyThemePreset(id)}
      />
    {/each}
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
  </section>

  <section class="meta-group">
    <div class="meta-heading">My appearances</div>
    {#if userThemes.length}
      <ThemePresetChips
        chips={userThemes.map((b) => ({ id: b.id, label: b.label }))}
        activeId={activeUserThemeId}
        ariaLabel="Saved appearances"
        showDelete={devOpen}
        onSelect={(id) => {
          const bundle = userThemes.find((b) => b.id === id)
          if (bundle) applyUserTheme(bundle)
        }}
        onDelete={(id) => {
          deleteUserTheme(id)
          userThemes = loadUserThemes()
        }}
      />
    {:else}
      <p class="config-note">No saved appearances yet.</p>
    {/if}
    {#if saveOpen}
      <div class="save-row">
        <input type="text" class="save-input" placeholder="Appearance name" bind:value={saveName} />
        <button type="button" class="btn-secondary" onclick={handleSave}>Save</button>
        <button type="button" class="inline-btn" onclick={() => (saveOpen = false)}>Cancel</button>
      </div>
    {:else}
      <button type="button" class="btn-secondary" onclick={() => (saveOpen = true)}>Save appearance…</button>
    {/if}
  </section>

  <section class="meta-group">
    <div class="radius-row">
      <label class="mini-field">
        <span>Window corners</span>
        <DecimalStepper
          value={prefs.material.radius.window}
          min={0}
          max={20}
          step={2}
          format={(n) => `${Math.round(n)}px`}
          editable
          ariaLabel="Window corner radius"
          onChange={(n) => patchWindowRadius(n)}
          onManualChange={(n) => patchWindowRadius(n)}
        />
      </label>
      <label class="mini-field">
        <span>Control corners</span>
        <DecimalStepper
          value={prefs.material.radius.control}
          min={0}
          max={12}
          step={1}
          format={(n) => `${Math.round(n)}px`}
          editable
          ariaLabel="Control corner radius"
          onChange={(n) => patchControlRadius(n)}
          onManualChange={(n) => patchControlRadius(n)}
        />
      </label>
    </div>
  </section>

  <div class="actions">
    <button type="button" class="btn-secondary" disabled={!isCustom} onclick={resetStudioThemePrefs}>
      Reset to Ice
    </button>
  </div>

  <details class="dev-collapse" open={devOpen}>
    <summary class="dev-summary" onclick={(e) => { e.preventDefault(); toggleDev() }}>
      Theme developer
    </summary>
    {#if devOpen}
      <ThemeAppearanceDevPanel {prefs} />
    {/if}
  </details>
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
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: 4px;
  }
  .preset-section-label {
    font-size: 8px;
    font-weight: 600;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
    margin-top: 4px;
  }
  .preset-section-label:first-child {
    margin-top: 0;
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
  .mini-field {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 9px;
    color: var(--edge);
    min-width: 0;
  }
  .radius-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .radius-row .mini-field :global(.decimal-stepper) {
    width: 100%;
  }
  .save-row {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .save-input {
    flex: 1;
    min-width: 0;
    height: var(--control-height-dense);
    font-size: 10px;
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    padding: 0 6px;
    background: var(--surface-input);
    color: var(--ink);
    font-family: inherit;
  }
  .actions {
    margin-top: 8px;
  }
  .dev-collapse {
    margin-top: 10px;
    border-top: 1px solid var(--border-frost-light);
    padding-top: 8px;
  }
  .dev-summary {
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--edge);
    cursor: pointer;
    list-style: none;
  }
  .dev-summary::-webkit-details-marker {
    display: none;
  }
</style>
