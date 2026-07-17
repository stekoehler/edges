<script lang="ts">
  import {
    beginPlacementGhost,
    builderPreview,
    clearPlacement,
    placeElementAt,
    placementGhost,
    rinkMenu,
  } from '../../store'

  let menu = $state<{ clientX: number; clientY: number; rinkPos: { x: number; y: number } } | null>(
    null,
  )
  let preview = $state<{ code: string; mode: 'jump' | 'spin' | 'step' } | null>(null)
  let ghost = $state<{ payload: { code: string; mode: 'jump' | 'spin' | 'step' } } | null>(null)

  rinkMenu.subscribe((v) => {
    menu = v
  })
  builderPreview.subscribe((v) => {
    preview = v
  })
  placementGhost.subscribe((v) => {
    ghost = v
  })

  function close() {
    rinkMenu.set(null)
  }

  function placeHere() {
    if (!menu) return
    const payload = ghost?.payload ?? preview
    if (!payload) return
    placeElementAt(payload, menu.rinkPos)
    close()
  }

  function dragFromHere() {
    if (!menu || !preview) return
    beginPlacementGhost(preview, menu.rinkPos)
    close()
  }

  function cancelPending() {
    clearPlacement()
    close()
  }

  const canPlace = $derived(Boolean(menu && (ghost || preview)))
</script>

<svelte:window onclick={close} />

{#if menu}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="menu"
    style="left:{menu.clientX}px;top:{menu.clientY}px"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.stopPropagation()}
    role="menu"
    tabindex="-1"
  >
    {#if canPlace}
      <button type="button" role="menuitem" onclick={placeHere}>
        Place {ghost?.payload.code ?? preview?.code} here
      </button>
    {/if}
    {#if preview && !ghost}
      <button type="button" role="menuitem" onclick={dragFromHere}>
        Drag {(preview).code} from here…
      </button>
    {/if}
    {#if ghost}
      <button type="button" role="menuitem" class="muted" onclick={cancelPending}>
        Cancel placement
      </button>
    {/if}
    {#if !canPlace}
      <span class="empty">Build an element in the design bar first</span>
    {/if}
  </div>
{/if}

<style>
  .menu {
    position: fixed;
    z-index: 200;
    min-width: 168px;
    padding: 4px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(16px);
    border: 1px solid rgba(185, 215, 234, 0.55);
    box-shadow: 0 12px 32px rgba(46, 74, 99, 0.18);
  }
  button {
    display: block;
    width: 100%;
    text-align: left;
    padding: 8px 10px;
    font-size: 11px;
    font-weight: 400;
    color: var(--ink);
    background: transparent;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  button:hover {
    background: rgba(118, 159, 205, 0.15);
  }
  button.muted {
    color: var(--edge);
  }
  .empty {
    display: block;
    padding: 8px 10px;
    font-size: 10px;
    color: var(--edge);
  }
</style>
