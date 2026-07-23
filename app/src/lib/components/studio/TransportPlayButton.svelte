<script lang="ts">
  interface Props {
    playing: boolean
    disabled?: boolean
    onToggle: () => void
  }

  let { playing, disabled = false, onToggle }: Props = $props()
</script>

<button
  type="button"
  class="transport-play"
  class:playing
  {disabled}
  aria-pressed={playing}
  aria-label={playing ? 'Pause' : 'Play'}
  title={disabled ? 'Attach music to play' : playing ? 'Pause' : 'Play'}
  onclick={onToggle}
>
  {#if playing}
    <svg width="11" height="11" viewBox="0 0 14 14" aria-hidden="true">
      <rect x="2" y="1" width="3.5" height="12" fill="currentColor" />
      <rect x="8.5" y="1" width="3.5" height="12" fill="currentColor" />
    </svg>
  {:else}
    <svg width="11" height="11" viewBox="0 0 14 14" aria-hidden="true">
      <polygon points="3,1 13,7 3,13" fill="currentColor" />
    </svg>
  {/if}
</button>

<style>
  .transport-play {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: none;
    color: var(--ink);
    border-radius: var(--control-radius);
    cursor: pointer;
    padding: 3px 4px;
    flex-shrink: 0;
    line-height: 1;
  }
  .transport-play:hover:not(:disabled) {
    color: var(--accent);
  }
  .transport-play.playing {
    color: var(--accent);
  }
  .transport-play:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
</style>
