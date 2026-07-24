<script lang="ts">
  import type { Snippet } from 'svelte'

  import './settingsForm.css'

  interface Props {
    title: string
    description?: string
    children: Snippet
  }

  let { title, description, children }: Props = $props()
</script>

<section class="settings-section">
  <h4 class="settings-section-header">{title}</h4>
  {#if description}
    <p class="settings-section-lead">{description}</p>
  {/if}
  <div class="settings-section-body settings-section-body--stack">
    {@render children()}
  </div>
</section>
