<script lang="ts">
  import MenuButton from './MenuButton.svelte'
  import { attachMusic, clearMusic, loaded, program } from '../../store'

  interface Props {
    onStatus?: (text: string | null, kind?: 'info' | 'error') => void
    onOpenBeatEditor?: () => void
  }

  let { onStatus, onOpenBeatEditor }: Props = $props()

  let fileInput: HTMLInputElement | undefined = $state()
  let busy = $state(false)

  const hasAudio = $derived(Boolean($loaded?.audioBlob && $program?.music?.audioRef))

  function onAttachClick() {
    fileInput?.click()
  }

  async function onFileChange(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    busy = true
    onStatus?.('Attaching music…', 'info')
    try {
      await attachMusic(file)
      onStatus?.(`Attached ${file.name}`, 'info')
      window.setTimeout(() => onStatus?.(null, 'info'), 4000)
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Attach failed', 'error')
    } finally {
      busy = false
    }
  }

  async function onRemoveClick() {
    busy = true
    try {
      await clearMusic()
      onStatus?.('Music removed', 'info')
      window.setTimeout(() => onStatus?.(null, 'info'), 3000)
    } finally {
      busy = false
    }
  }
</script>

<input bind:this={fileInput} type="file" accept="audio/*" hidden onchange={onFileChange} />

<MenuButton
  label="Music"
  icon="audio_file"
  iconOnly
  appearance="ghost"
  disabled={!$program || busy}
>
  {#snippet menu()}
    <button type="button" class="menu-item" disabled={!$program || busy} onclick={onAttachClick}>
      Attach…
    </button>
    {#if hasAudio}
      <button type="button" class="menu-item" disabled={busy} onclick={onRemoveClick}>Remove</button>
      <button
        type="button"
        class="menu-item"
        disabled={!$program}
        onclick={() => onOpenBeatEditor?.()}
      >
        Beats…
      </button>
    {/if}
  {/snippet}
</MenuButton>
