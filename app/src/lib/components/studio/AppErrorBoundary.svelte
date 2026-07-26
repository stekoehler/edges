<script lang="ts">
  import type { Snippet } from 'svelte'
  import AppErrorFallback from './AppErrorFallback.svelte'
  import { appFatalError, clearAppFatalError } from '../../studio/appErrorState'

  interface Props {
    children: Snippet
  }

  let { children }: Props = $props()

  let fatalMessage = $state<string | null>(null)

  appFatalError.subscribe((v) => {
    fatalMessage = v
  })
</script>

{#if fatalMessage}
  <AppErrorFallback
    message={fatalMessage}
    onRetry={() => {
      clearAppFatalError()
      window.location.reload()
    }}
  />
{:else}
  <svelte:boundary>
    {@render children()}
    {#snippet failed(error, reset)}
      <AppErrorFallback
        message={error instanceof Error ? error.message : 'Something went wrong'}
        onRetry={() => {
          clearAppFatalError()
          reset()
        }}
      />
    {/snippet}
  </svelte:boundary>
{/if}
