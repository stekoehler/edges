<script lang="ts">
  import type { Snippet } from 'svelte'

  import './fieldGrid.css'

  interface Props {
    label: string
    locked?: boolean
    children: Snippet
  }

  let { label, locked = false, children }: Props = $props()
</script>

<div class="field" class:locked>
  <span class="field-label">{label}</span>
  <div class="field-control">
    {@render children()}
  </div>
</div>
