<script lang="ts">
  import DecimalStepper from '../design/DecimalStepper.svelte'
  import {
    athleteProfile,
    setAthleteProfile,
    setStudioConfig,
    studioConfig,
  } from '../../store'
  import type { AthleteProfile } from '../../types-athlete'
  import { personalizationAllowed } from '../../governance/featureGate'
  import {
    athletePlanningAtDefaults,
    personalizationSectionAtDefaults,
    resetPreferencesSection,
  } from '../../preferences/reset'
  import SettingsSection from './SettingsSection.svelte'
  import SettingsToggleRow from './SettingsToggleRow.svelte'
  import { formatKeyCode } from '../../studio/keyboardShortcuts'
  import {
    formatRinkMarkerZoomCoupling,
    RINK_MARKER_ZOOM_COUPLING_DEFAULT,
    RINK_MARKER_ZOOM_COUPLING_MAX,
    RINK_MARKER_ZOOM_COUPLING_MIN,
    RINK_MARKER_ZOOM_COUPLING_STEP,
  } from '../../studio/rinkMarkerZoom'
  import {
    formatPathSnapRadius,
    PATH_SNAP_RADIUS_DEFAULT_M,
    PATH_SNAP_RADIUS_MAX_M,
    PATH_SNAP_RADIUS_MIN_M,
    PATH_SNAP_RADIUS_STEP_M,
  } from '../../studio/pathSnapRadius'
  import {
    hockeyMarkersAvailable,
    RINK_LINE_PRESETS,
    rinkLinePresetLabel,
    type RinkLinePreset,
  } from '../../rink/rinkMarkings'
  import { studioShortcuts } from '../../preferences/shortcutPrefs'
  import './settingsForm.css'

  let rippleHoldCode = $state('KeyR')

  let profile = $state<AthleteProfile | null>(null)
  let studioPrefs = $state({
    blockPathTimeOverlap: false,
    showIceCoverageHeatmap: false,
    showPathDirectionMarkers: false,
    rinkMarkerZoomCoupling: RINK_MARKER_ZOOM_COUPLING_DEFAULT,
    showElementNumbering: false,
    showChapterMarkerColors: true,
    rinkLinePreset: 'isu_quarter' as RinkLinePreset,
    showHockeyMarkers: false,
    autoPathOnPlacement: false,
    placeAtDanglingPathTip: true,
    freehandPathDrawDefault: true,
    autoSavePaths: true,
    pathSnapRadiusM: PATH_SNAP_RADIUS_DEFAULT_M,
    autoRefitPathGlide: true,
    rippleTimelineMoves: false,
  })

  studioShortcuts.subscribe((s) => {
    rippleHoldCode = s.rippleHoldCode
  })

  athleteProfile.subscribe((v) => {
    profile = v
  })
  studioConfig.subscribe((v) => {
    studioPrefs = {
      blockPathTimeOverlap: v.blockPathTimeOverlap,
      showIceCoverageHeatmap: v.showIceCoverageHeatmap,
      showPathDirectionMarkers: v.showPathDirectionMarkers,
      rinkMarkerZoomCoupling: v.rinkMarkerZoomCoupling,
      showElementNumbering: v.showElementNumbering,
      showChapterMarkerColors: v.showChapterMarkerColors,
      rinkLinePreset: v.rinkLinePreset,
      showHockeyMarkers: v.showHockeyMarkers,
      autoPathOnPlacement: v.autoPathOnPlacement,
      placeAtDanglingPathTip: v.placeAtDanglingPathTip,
      freehandPathDrawDefault: v.freehandPathDrawDefault,
      autoSavePaths: v.autoSavePaths,
      pathSnapRadiusM: v.pathSnapRadiusM,
      autoRefitPathGlide: v.autoRefitPathGlide,
      rippleTimelineMoves: v.rippleTimelineMoves,
    }
  })

  const stretchFloorsActive = $derived(personalizationAllowed('STRETCH_FLOORS', profile))
  const planningAtDefaults = $derived(athletePlanningAtDefaults(profile))
  const personalizationAtDefaults = $derived(personalizationSectionAtDefaults(studioPrefs))
  const rippleHoldLabel = $derived(formatKeyCode(rippleHoldCode))
  const hockeyMarkersEnabled = $derived(hockeyMarkersAvailable(studioPrefs.rinkLinePreset))

  function onRinkLinePresetChange(event: Event) {
    const value = (event.currentTarget as HTMLSelectElement).value as RinkLinePreset
    if (value === 'isu_quarter') {
      setStudioConfig({ rinkLinePreset: value, showHockeyMarkers: false })
      return
    }
    setStudioConfig({ rinkLinePreset: value })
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
    <SettingsSection title="Timeline warnings">
      <SettingsToggleRow
        label="Block moves into path glide time"
        checked={studioPrefs.blockPathTimeOverlap}
        footnote="When off, overlapping a glide path shows a warning. When on, timeline drags that cut into path time are rejected."
        onchange={(checked) => setStudioConfig({ blockPathTimeOverlap: checked })}
      />
    </SettingsSection>

    <SettingsSection title="Path authoring">
      <div class="settings-toggle-stack">
        <SettingsToggleRow
          label="Auto-connect paths when staging"
          checked={studioPrefs.autoPathOnPlacement}
          onchange={(checked) => setStudioConfig({ autoPathOnPlacement: checked })}
        />
        <SettingsToggleRow
          label="Place new elements at a drawn path's dangling tip"
          checked={studioPrefs.placeAtDanglingPathTip}
          onchange={(checked) => setStudioConfig({ placeAtDanglingPathTip: checked })}
        />
        <SettingsToggleRow
          label="Draw paths freehand by default"
          checked={studioPrefs.freehandPathDrawDefault}
          onchange={(checked) => setStudioConfig({ freehandPathDrawDefault: checked })}
        />
        <SettingsToggleRow
          label="Save paths when leaving draw mode"
          checked={studioPrefs.autoSavePaths}
          onchange={(checked) => setStudioConfig({ autoSavePaths: checked })}
        />
        <SettingsToggleRow
          label="Make room for path glide time"
          checked={studioPrefs.autoRefitPathGlide}
          onchange={(checked) => setStudioConfig({ autoRefitPathGlide: checked })}
        />
        <SettingsToggleRow
          label="Always ripple timeline moves"
          checked={studioPrefs.rippleTimelineMoves}
          onchange={(checked) => setStudioConfig({ rippleTimelineMoves: checked })}
        />
      </div>
      <div class="settings-control-grid zoom-coupling-grid">
        <div class="settings-control-cell">
          <span class="settings-control-label">Element snap radius</span>
          <DecimalStepper
            value={studioPrefs.pathSnapRadiusM}
            min={PATH_SNAP_RADIUS_MIN_M}
            max={PATH_SNAP_RADIUS_MAX_M}
            step={PATH_SNAP_RADIUS_STEP_M}
            format={formatPathSnapRadius}
            editable
            ariaLabel="Element snap radius"
            onChange={(value) => setStudioConfig({ pathSnapRadiusM: value })}
            onManualChange={(value) => setStudioConfig({ pathSnapRadiusM: value })}
          />
        </div>
      </div>
      <p class="settings-footnote">
        Auto-connect draws a straight blade path from the previous element when you stage on ice.
        While auto-connect is on, Clear path is disabled — paths are managed by placement.<br /><br />
        Place at dangling tip is the "anchor, draw ahead, then place" workflow: draw and save a
        path before the next element exists, and the next element you stage lands right where
        that path ends — your hand-drawn geometry resolves onto it instead of getting dropped as
        stale on the next repair. Turn this off and new elements ignore drawn-ahead paths
        entirely.<br /><br />
        Freehand default controls how a new "Draw path" session starts — sketch a stroke, or click
        to add points one at a time. The Freehand button on the draw HUD still switches for that
        one session.<br /><br />
        Auto-save commits path edits when you leave draw mode — Esc still cancels.<br /><br />
        Glide refit nudges the path target later on the timeline when the gap is too short (warns or
        blocks if that would overlap the next event).<br /><br />
        Hold <strong>{rippleHoldLabel}</strong> while dragging a clip for quick ripple edits, or turn on
        <strong>Always ripple</strong> above to keep ripple on. Ripple shifts everything at or after the
        moved element by the same amount so gaps stay even.<br /><br />
        <strong>Element snap radius</strong> — how close a drawn point must come to an element
        before the path links to it and the leg ends there. Lower it on dense programs so a
        transition can route past a nearby element without attaching to it; raise it to make
        snapping easier to hit. Default 1.4 m.
      </p>
    </SettingsSection>

    <SettingsSection title="Rink settings">
      <div class="settings-control-grid zoom-coupling-grid">
        <div class="settings-control-cell settings-control-cell--full">
          <span class="settings-control-label">Blue line placement</span>
          <select
            class="ui-select"
            value={studioPrefs.rinkLinePreset}
            aria-label="Blue line placement"
            onchange={onRinkLinePresetChange}
          >
            {#each RINK_LINE_PRESETS as preset (preset)}
              <option value={preset}>{rinkLinePresetLabel(preset)}</option>
            {/each}
          </select>
        </div>
      </div>
      <div class="settings-toggle-stack">
        <SettingsToggleRow
          label="Hockey markers"
          checked={studioPrefs.showHockeyMarkers}
          disabled={!hockeyMarkersEnabled}
          footnote={hockeyMarkersEnabled
            ? 'Goal lines, center circle, and four end-zone face-off circles. Overlay only — does not change program coordinates or compliance.'
            : 'Switch to IIHF or NHL preset to show hockey markings.'}
          onchange={(checked) => setStudioConfig({ showHockeyMarkers: checked })}
        />
        <SettingsToggleRow
          label="Show path markers"
          checked={studioPrefs.showPathDirectionMarkers}
          onchange={(checked) => setStudioConfig({ showPathDirectionMarkers: checked })}
        />
        <SettingsToggleRow
          label="Show element numbering"
          checked={studioPrefs.showElementNumbering}
          onchange={(checked) => setStudioConfig({ showElementNumbering: checked })}
        />
        <SettingsToggleRow
          label="Chapter colors on markers"
          checked={studioPrefs.showChapterMarkerColors}
          footnote="Rings deepen with each chapter when the program has two or more. Off or fewer than two chapters keeps today's neutral markers."
          onchange={(checked) => setStudioConfig({ showChapterMarkerColors: checked })}
        />
      </div>
      <div class="settings-control-grid zoom-coupling-grid">
        <div class="settings-control-cell">
          <span class="settings-control-label">Marker zoom coupling</span>
          <DecimalStepper
            value={studioPrefs.rinkMarkerZoomCoupling}
            min={RINK_MARKER_ZOOM_COUPLING_MIN}
            max={RINK_MARKER_ZOOM_COUPLING_MAX}
            step={RINK_MARKER_ZOOM_COUPLING_STEP}
            format={formatRinkMarkerZoomCoupling}
            editable
            ariaLabel="Marker zoom coupling"
            onChange={(value) => setStudioConfig({ rinkMarkerZoomCoupling: value })}
            onManualChange={(value) => setStudioConfig({ rinkMarkerZoomCoupling: value })}
          />
        </div>
      </div>
      <p class="settings-footnote">
        Path markers place direction chevrons every 3 m along blade paths. Element numbering shows
        program order beside each rink marker. Chapter rings tint element markers only — paths stay neutral.<br /><br />
        <strong>Marker zoom coupling</strong> — 0 keeps today’s fixed screen size; 1 scales glyphs and labels with
        rink zoom; 0.5 is a middle ground. Default 0.3.
      </p>
    </SettingsSection>

    <SettingsSection title="Heatmap settings">
      <SettingsToggleRow
        label="Show coverage heatmap on rink"
        checked={studioPrefs.showIceCoverageHeatmap}
        onchange={(checked) => setStudioConfig({ showIceCoverageHeatmap: checked })}
      />
      <div class="settings-control-grid heatmap-grid">
        <div class="settings-control-cell" class:locked={!stretchFloorsActive}>
          <span class="settings-control-label">Min stretch (0 = off)</span>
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
        </div>
        <div class="settings-control-cell" class:locked={!stretchFloorsActive}>
          <span class="settings-control-label">Min zone % (0 = off)</span>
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
        </div>
      </div>
      <p class="settings-footnote">
        {#if stretchFloorsActive}
          Heatmap overlay uses drawn paths (1.5 m blade corridor). Stretch floors flag programs in the PCS tab.
        {:else}
          Stretch floors are locked until consent is attested on the Athlete tab.
        {/if}
      </p>
    </SettingsSection>

    <div class="settings-actions">
      <button
        type="button"
        class="settings-reset-btn"
        disabled={personalizationAtDefaults}
        onclick={() => resetPreferencesSection('personalization')}
      >
        Reset display &amp; path settings
      </button>
      <button
        type="button"
        class="settings-reset-btn"
        disabled={planningAtDefaults}
        onclick={() => resetPreferencesSection('athlete')}
      >
        Reset heatmap floors
      </button>
    </div>
  </div>
{:else}
  <p class="settings-placeholder">Load or create an athlete profile to edit personalization defaults.</p>
{/if}

<style>
  .heatmap-grid {
    margin-top: 8px;
  }

  .zoom-coupling-grid {
    margin-top: 8px;
    max-width: 220px;
  }
</style>
