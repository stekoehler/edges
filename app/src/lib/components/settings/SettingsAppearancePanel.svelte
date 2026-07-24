<script lang="ts">
  import ThemeAppearanceSection from '../studio/ThemeAppearanceSection.svelte'
  import './settingsForm.css'
</script>

<div class="settings-form settings-appearance">
  <ThemeAppearanceSection layout="settings" />
</div>

<style>
  .settings-appearance :global(.collapse-section) {
    margin: 0;
    background: transparent;
  }
  .settings-appearance :global(.save-row) {
    max-width: 20rem;
  }
  .settings-appearance :global(.save-input) {
    flex: 1 1 8rem;
    width: auto;
    max-width: 14rem;
  }
</style>
