<script lang="ts">
  import ComplianceCustomMode from './ComplianceCustomMode.svelte'
  import ComplianceProfilesMode from './ComplianceProfilesMode.svelte'
  import SettingsSection from './SettingsSection.svelte'
  import './settingsForm.css'

  type ComplianceMode = 'profiles' | 'custom'

  let mode = $state<ComplianceMode>('custom')
</script>

<div class="settings-form compliance-panel">
  <div class="compliance-mode-rail">
    <div
      class="compliance-mode-toggle design-segment-control segment-control--fit"
      role="group"
      aria-label="Compliance mode"
    >
      <button
        type="button"
        class="design-segment-btn"
        class:active={mode === 'profiles'}
        onclick={() => (mode = 'profiles')}
      >
        Profiles
      </button>
      <button
        type="button"
        class="design-segment-btn"
        class:active={mode === 'custom'}
        onclick={() => (mode = 'custom')}
      >
        Custom
      </button>
    </div>
  </div>

  {#if mode === 'profiles'}
    <ComplianceProfilesMode />
  {:else}
    <ComplianceCustomMode />
  {/if}
</div>

<style>
  .compliance-panel {
    gap: 10px;
    flex: 1;
    min-height: min(36rem, 72vh);
    display: flex;
    flex-direction: column;
  }

  .compliance-panel :global(.compliance-profiles),
  .compliance-panel :global(.custom-profiles) {
    flex: 1;
    min-height: 0;
  }

  /* Rail keeps segment toggle inside scroll clip (active pill border needs headroom). */
  .compliance-mode-rail {
    flex-shrink: 0;
    padding: 6px 0 2px;
    margin: 0;
  }

  .compliance-mode-toggle {
    align-self: flex-start;
  }

  .compliance-mode-toggle :global(.design-segment-btn.active) {
    /* Inset ring — stays inside fixed chip height; avoids top border clip in scroll pane */
    border-color: transparent;
    box-shadow: inset 0 0 0 1px var(--border-accent-medium);
  }
</style>
