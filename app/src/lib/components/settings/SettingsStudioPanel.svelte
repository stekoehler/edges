<script lang="ts">
  import {
    FIXED_SHORTCUT_CATALOG,
    formatKeyCode,
    rippleHoldCatalogEntry,
  } from '../../studio/keyboardShortcuts'
  import {
    setStudioShortcuts,
    studioShortcuts,
  } from '../../preferences/shortcutPrefs'
  import { resetPreferencesSection, studioSectionAtDefaults } from '../../preferences/reset'
  import { DEFAULT_STUDIO_CONFIG, setStudioConfig, studioConfig, type StudioConfig } from '../../studio/studioConfig'
  import ShortcutKeyField from './ShortcutKeyField.svelte'
  import SettingsSection from './SettingsSection.svelte'
  import SettingsToggleRow from './SettingsToggleRow.svelte'
  import './settingsForm.css'

  let prefs = $state<StudioConfig>({ ...DEFAULT_STUDIO_CONFIG })
  let shortcuts = $state({ rippleHoldCode: 'KeyR' })

  studioConfig.subscribe((v) => {
    prefs = v
  })
  studioShortcuts.subscribe((v) => {
    shortcuts = v
  })

  const studioAtDefaults = $derived(studioSectionAtDefaults(prefs))
</script>

<div class="settings-form">
  <SettingsSection
    title="Keyboard shortcuts"
    description="Hold keys apply while pressed — useful for quick timeline ripple without leaving a mode on."
  >
    <div class="shortcut-table" role="list">
      {#each FIXED_SHORTCUT_CATALOG as row (row.id)}
        <div class="shortcut-row" role="listitem">
          <span class="shortcut-label">{row.label}</span>
          <kbd class="shortcut-keys">{row.keys}</kbd>
        </div>
      {/each}
      <div class="shortcut-row shortcut-row--editable" role="listitem">
        <span class="shortcut-label">{rippleHoldCatalogEntry(shortcuts.rippleHoldCode).label}</span>
        <ShortcutKeyField
          code={shortcuts.rippleHoldCode}
          ariaLabel="Ripple hold key"
          onchange={(code) => setStudioShortcuts({ rippleHoldCode: code })}
        />
      </div>
    </div>
    <p class="settings-footnote">
      Ripple shifts later timeline clips when you move an earlier one. Hold
      <strong>{formatKeyCode(shortcuts.rippleHoldCode)}</strong> while dragging, or turn on
      <strong>Always ripple</strong> under Personalization.<br /><br />
      <strong>Space</strong> play/pause (keyup; Space+drag pans the rink).
      <strong>,</strong> / <strong>.</strong> nudge playhead ±1 beat.
      <strong>P</strong> draw path on selection. See <code>docs/STUDIO_SHORTCUTS.md</code> for the full
      list and backlog.
    </p>
  </SettingsSection>

  <SettingsSection
    title="Roster & compliance gating"
    description="Off by default only once an athlete profile with a roster is loaded. Turn this on if you don't track athlete profiles, or want every element available regardless of what's marked known."
  >
    <SettingsToggleRow
      label="Ignore known-element gating"
      checked={prefs.ignoreRosterGating}
      footnote="When on, jump/spin/step chips never grey out as 'not yet landed' — every element is placeable."
      onchange={(checked) => setStudioConfig({ ignoreRosterGating: checked })}
    />
  </SettingsSection>

  <SettingsSection
    title="Studio display & timeline"
    description="Reset here restores studio prefs and shortcuts — including path markers, numbering, coverage heatmap, and glide-time blocking, even though those are edited under Personalization. Rink line preset, hockey markers, and path-authoring toggles (auto-connect, auto-save, glide refit, always-ripple) have their own reset under Personalization instead."
  >
    <p class="settings-footnote">
      Open <strong>Settings → Personalization</strong> for path markers, element numbering, coverage
      heatmap, and glide-time blocking.
    </p>
  </SettingsSection>

  <div class="settings-actions">
    <button
      type="button"
      class="settings-reset-btn"
      disabled={studioAtDefaults}
      onclick={() => resetPreferencesSection('studio')}
    >
      Reset Studio section
    </button>
  </div>
</div>

<style>
  .shortcut-table {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .shortcut-row {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 12px;
    align-items: center;
    min-width: 0;
  }

  .shortcut-row--editable {
    align-items: center;
  }

  .shortcut-label {
    font-size: var(--type-md);
    color: var(--ink);
    line-height: 1.35;
    min-width: 0;
  }

  .shortcut-keys {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 2rem;
    height: var(--control-height-input);
    padding: 0 8px;
    border-radius: var(--control-radius);
    border: 1px solid var(--border-frost);
    background: var(--surface-pane-muted);
    font-size: var(--type-sm);
    font-weight: 600;
    font-family: inherit;
    color: var(--edge);
    white-space: nowrap;
  }
</style>
