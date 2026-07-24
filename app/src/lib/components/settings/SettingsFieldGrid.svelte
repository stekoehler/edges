<script lang="ts">
  import type { Snippet } from 'svelte'

  import './fieldGrid.css'

  interface Props {
    /** How many label+control pairs fit on one row (2–4). */
    perRow?: 2 | 3 | 4
    children: Snippet
  }

  let { perRow = 3, children }: Props = $props()
</script>

<div class="field-grid" style="--field-grid-per-row: {perRow}">
  {@render children()}
</div>
