<script lang="ts">
  interface Props {
    value?: 'known' | 'rates'
  }

  let { value = $bindable<'known' | 'rates'>('known') }: Props = $props()
</script>

<div class="design-segment-control roster-view-toggle" role="group" aria-label="Roster view">
  <button type="button" class="design-segment-btn" class:active={value === 'known'} onclick={() => (value = 'known')}>
    Known
  </button>
  <button type="button" class="design-segment-btn" class:active={value === 'rates'} onclick={() => (value = 'rates')}>
    Rates
  </button>
</div>

<style>
  .roster-view-toggle {
    flex-shrink: 0;
  }
</style>
