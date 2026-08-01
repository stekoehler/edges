<script lang="ts">
  import { onMount } from 'svelte'
  import {
    dismissNarrowViewportNotice,
    wasNarrowViewportNoticeDismissed,
  } from '../../preferences/narrowViewportPrefs'

  // Matches LibraryScreen.svelte's own `@media (max-width: 720px)` collapse breakpoint —
  // same threshold docs/HOSTING.md documents as "degraded" for Studio's desk layout.
  const NARROW_QUERY = '(max-width: 719px)'

  let narrow = $state(false)
  let dismissed = $state(false)

  onMount(() => {
    dismissed = wasNarrowViewportNoticeDismissed()
    const mql = window.matchMedia(NARROW_QUERY)
    narrow = mql.matches
    const onChange = (e: MediaQueryListEvent) => {
      narrow = e.matches
    }
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  })

  function dismiss() {
    dismissed = true
    dismissNarrowViewportNotice()
  }
</script>

{#if narrow && !dismissed}
  <div class="narrow-viewport-notice overlay-shell material-shell-overlay" data-surface="overlay" role="status">
    <p class="message">
      EDGES Studio works best at 960px and wider. On a phone? <a href="/rinkside/">Rinkside</a>
      is the boards-side companion.
    </p>
    <button type="button" class="dismiss-btn" onclick={dismiss} aria-label="Dismiss">×</button>
  </div>
{/if}

<style>
  .narrow-viewport-notice {
    position: fixed;
    right: 8px;
    bottom: 8px;
    z-index: 1200;
    display: flex;
    align-items: flex-start;
    gap: 8px;
    width: min(20rem, calc(100vw - 16px));
    padding: 10px 12px;
    border-radius: var(--window-radius, 12px);
    box-shadow: var(--shadow-overlay, 0 12px 40px rgba(0, 0, 0, 0.18));
  }

  .message {
    margin: 0;
    flex: 1;
    font-size: var(--type-sm);
    line-height: 1.4;
    color: var(--ink);
  }

  .message a {
    color: var(--accent-coral);
    text-decoration: underline;
  }

  .dismiss-btn {
    flex-shrink: 0;
    border: none;
    background: none;
    padding: 0;
    width: 1.25rem;
    height: 1.25rem;
    line-height: 1;
    font-size: 1rem;
    color: var(--edge);
    cursor: pointer;
  }
</style>
