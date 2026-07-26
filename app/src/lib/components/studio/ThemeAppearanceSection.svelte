<script lang="ts">
  import { get } from 'svelte/store'
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import SettingsField from '../settings/SettingsField.svelte'
  import SettingsFieldGrid from '../settings/SettingsFieldGrid.svelte'
  import ThemePresetChips from './ThemePresetChips.svelte'
  import ThemeAppearanceDevPanel from './ThemeAppearanceDevPanel.svelte'
  import CollapsibleSection from './CollapsibleSection.svelte'
  import {
    applyThemePreset,
    coachThemePresets,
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
  import { appearanceSectionAtDefaults, resetPreferencesSection } from '../../preferences/reset'
  import type { ThemeAnchors, ThemeMode, ThemeSystemColors } from '../../theme/types'
  import type { ThemeBundle } from '../../studio/userThemes'

  interface Props {
    /** Pane Config uses stacked layout; Settings uses two-column coach layout. */
    layout?: 'pane' | 'settings'
  }

  let { layout = 'pane' }: Props = $props()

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
    { kind: 'system', key: 'success', label: 'Success' },
    { kind: 'system', key: 'error', label: 'Error' },
    { kind: 'system', key: 'info', label: 'Links' },
  ]

  let prefs = $state<StudioThemePrefs>(defaultStudioThemePrefs())

  let userThemes = $state<ThemeBundle[]>([])
  let saveOpen = $state(false)
  let saveName = $state('')
  let devOpen = $state(false)

  const coachPresets = $derived(coachThemePresets(prefs.mode))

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
  const appearanceAtDefaults = $derived(appearanceSectionAtDefaults(prefs))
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

<div class="appearance" class:appearance--settings={layout === 'settings'}>
  {#if layout === 'settings'}
    <div class="appearance-settings-stack">
      <section class="appearance-block">
        <h3 class="section-heading">Themes</h3>
        <div class="appearance-mode" role="group" aria-label="Appearance mode">
          <div class="design-segment-control mode-toggle segment-control--fit">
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
        <ThemePresetChips
          chips={coachPresets.map((p) => ({
            id: p.id,
            label: p.id === 'ice' ? 'Ice (default)' : p.label,
            description: p.description,
          }))}
          activeId={activePresetId}
          ariaLabel="Themes"
          onSelect={(id) => applyThemePreset(id)}
        />
      </section>

      <section class="appearance-block">
        <h3 class="section-heading">Colors</h3>
        <div class="swatch-flow" role="group" aria-label="Appearance colors">
          <span class="swatch-group-label">Program</span>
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
          <span class="swatch-group-label">Studio UI</span>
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

      <section class="appearance-block">
        <h3 class="section-heading">Saved appearances</h3>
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

      <section class="appearance-block appearance-block--corners">
        <h3 class="section-heading">Corners</h3>
        <SettingsFieldGrid perRow={2}>
          <SettingsField label="Window corners">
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
          </SettingsField>
          <SettingsField label="Control corners">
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
          </SettingsField>
        </SettingsFieldGrid>
      </section>
    </div>

    <details class="dev-collapse" open={devOpen}>
      <summary
        class="dev-summary"
        aria-expanded={devOpen}
        onclick={(e) => {
          e.preventDefault()
          toggleDev()
        }}
      >
        Advanced · theme developer<span class="dev-summary-chevron" aria-hidden="true"
          >{devOpen ? ' ▾' : ' ▸'}</span
        >
      </summary>
      {#if devOpen}
        <ThemeAppearanceDevPanel {prefs} compact />
      {/if}
      <div class="advanced-resets">
        <button type="button" class="settings-reset-btn" disabled={!isCustom} onclick={resetStudioThemePrefs}>
          Reset to Ice
        </button>
        <button
          type="button"
          class="settings-reset-btn"
          disabled={appearanceAtDefaults}
          onclick={() => resetPreferencesSection('appearance')}
        >
          Reset Appearance section
        </button>
      </div>
    </details>
  {:else}
  <div class="appearance-mode" role="group" aria-label="Appearance mode">
    <div class="design-segment-control mode-toggle segment-control--fit">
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
    Themes filter by mode. Advanced: swatches, saved looks, corners.
  </p>

  <div class="preset-section">
    <div class="preset-section-label">Themes</div>
    <ThemePresetChips
      chips={coachPresets.map((p) => ({
        id: p.id,
        label: p.id === 'ice' ? 'Ice (default)' : p.label,
        description: p.description,
      }))}
      activeId={activePresetId}
      ariaLabel="Themes"
      onSelect={(id) => applyThemePreset(id)}
    />
  </div>

  <CollapsibleSection title="Advanced" expanded={false}>
    <section class="meta-group meta-group-first">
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
      <div class="meta-heading">Studio UI</div>
      <div class="swatch-grid" role="group" aria-label="Studio UI colors">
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
      <div class="meta-heading">Saved appearances</div>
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
      <summary
        class="dev-summary"
        aria-expanded={devOpen}
        onclick={(e) => {
          e.preventDefault()
          toggleDev()
        }}
      >
        Theme developer<span class="dev-summary-chevron" aria-hidden="true">{devOpen ? ' ▾' : ' ▸'}</span>
      </summary>
      {#if devOpen}
        <ThemeAppearanceDevPanel {prefs} compact />
      {/if}
    </details>
  </CollapsibleSection>
  {/if}
</div>

<style>
  .appearance {
    min-width: 0;
    padding-top: 8px;
  }
  .appearance--settings {
    padding-top: 0;
  }
  .appearance-settings-stack {
    display: flex;
    flex-direction: column;
    gap: 20px;
    min-width: 0;
    width: 100%;
  }
  .appearance-block {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }
  .appearance-block--corners {
    gap: 10px;
    padding-top: 4px;
    border-top: 1px solid var(--border-frost-light);
  }
  .section-heading {
    margin: 0;
    font-size: var(--type-sm);
    font-weight: 600;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--ink);
  }
  .color-subsection {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .color-subsection + .color-subsection {
    margin-top: 4px;
  }
  .appearance--settings .mode-toggle {
    width: fit-content;
    max-width: 100%;
    align-self: flex-start;
  }
  .appearance--settings .mode-toggle .design-segment-btn {
    flex: 0 1 auto;
    min-width: 3.25rem;
    padding-left: 10px;
    padding-right: 10px;
  }
  .swatch-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px 8px;
  }
  .appearance--settings .swatch-flow {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 5px;
    width: 100%;
  }
  .appearance--settings .swatch-group-label {
    flex: 0 0 100%;
    font-size: var(--type-sm);
    font-weight: 600;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--ink);
    margin: 0;
  }
  .appearance--settings .swatch-group-label:not(:first-child) {
    margin-top: 4px;
  }
  .appearance--settings .swatch-flow .swatch-cell {
    flex: 0 0 4.25rem;
    width: 4.25rem;
  }
  .appearance-mode {
    margin-bottom: 8px;
  }
  .mode-toggle:not(.segment-control--fit) {
    width: 100%;
  }
  .mode-toggle:not(.segment-control--fit) .design-segment-btn {
    flex: 1;
    min-width: 0;
  }
  .config-note {
    font-size: var(--type-caption);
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
  .meta-group-first {
    margin-top: 0;
    padding-top: 4px;
    border-top: none;
  }
  .meta-heading {
    font-size: var(--type-sm);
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
    font-size: var(--type-micro);
    font-weight: 600;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--edge);
    margin-top: 4px;
  }
  .preset-section-label:first-child {
    margin-top: 0;
  }
  .appearance--settings .appearance-block--corners :global(.field-grid) {
    width: fit-content;
    max-width: 100%;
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
  }
  .swatch-label {
    font-size: var(--type-micro);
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
    font-size: var(--type-caption);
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
    height: var(--control-height-input);
    font-size: var(--type-sm);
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
  .advanced-resets {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid var(--border-frost-light);
  }
  .dev-summary {
    font-size: var(--type-caption);
    font-weight: 600;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--edge);
    cursor: pointer;
    list-style: none;
  }
  .dev-summary-chevron {
    font-weight: 600;
  }
  .dev-summary::-webkit-details-marker {
    display: none;
  }
</style>
