<script lang="ts">
  import type { Snippet } from 'svelte'

  import './fieldGrid.css'

  interface Props {
    label: string
    children: Snippet
  }

  let { label, children }: Props = $props()
</script>

<div class="field-row">
  <span class="field-row-label">{label}</span>
  <div class="field-row-control">
    {@render children()}
  </div>
</div>
