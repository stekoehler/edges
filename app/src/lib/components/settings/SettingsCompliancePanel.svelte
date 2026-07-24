<script lang="ts">
  import SettingsSection from './SettingsSection.svelte'
  import './settingsForm.css'
</script>

<div class="settings-form">
  <SettingsSection title="Requirements profiles">
    <p class="settings-placeholder">
      Bundled requirements profiles are validated against
      <code>data/schema/requirements.schema.json</code> in CI. Profile editor and inspection UI ship in
      Stage 2. Programs still pick rulesets from the Program tab today.
    </p>
  </SettingsSection>
</div>
