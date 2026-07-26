<script lang="ts">
  import MaterialSymbol from './MaterialSymbol.svelte'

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
  <MaterialSymbol name={playing ? 'pause_circle' : 'play_circle'} size={14} />
</button>

<style>
  .transport-play {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: none;
    color: var(--text);
    border-radius: var(--control-radius);
    cursor: pointer;
    padding: 2px;
    flex-shrink: 0;
    line-height: 1;
  }
  .transport-play:hover:not(:disabled) {
    color: var(--accent);
  }
  .transport-play:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
</style>
