<script lang="ts">
  import './settingsForm.css'

  interface Props {
    label: string
    checked: boolean
    disabled?: boolean
    footnote?: string
    /** macOS-style: label left, switch right */
    layout?: 'compact' | 'mac'
    onchange: (checked: boolean) => void
  }

  let { label, checked, disabled = false, footnote, layout = 'mac', onchange }: Props = $props()

  function onInput(e: Event) {
    if (disabled) return
    onchange((e.target as HTMLInputElement).checked)
  }
</script>

<label class="settings-toggle-row" class:settings-toggle-row--mac={layout === 'mac'} class:disabled>
  <span class="settings-toggle-label">{label}</span>
  <span class="switch">
    <input type="checkbox" {checked} {disabled} onchange={onInput} />
    <span class="switch-track"></span>
  </span>
</label>
{#if footnote}
  <p class="settings-footnote">{footnote}</p>
{/if}
