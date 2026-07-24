<script lang="ts">
  import type { Snippet } from 'svelte'

  import './settingsForm.css'

  interface Props {
    label: string
    footnote?: string
    locked?: boolean
    /** Wider control column for selects */
    wide?: boolean
    children: Snippet
  }

  let { label, footnote, locked = false, wide = false, children }: Props = $props()
</script>

<div
  class="settings-inline-field"
  class:settings-inline-field--wide={wide}
  class:locked
>
  <span class="settings-row-label">{label}</span>
  <div class="settings-row-control">
    {@render children()}
  </div>
</div>
{#if footnote}
  <p class="settings-footnote">{footnote}</p>
{/if}
