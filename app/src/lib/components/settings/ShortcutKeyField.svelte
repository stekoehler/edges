<script lang="ts">
  import { captureShortcutCode, formatKeyCode, shortcutCaptureActive } from '../../studio/keyboardShortcuts'

  interface Props {
    code: string
    ariaLabel: string
    onchange: (code: string) => void
  }

  let { code, ariaLabel, onchange }: Props = $props()

  let listening = $state(false)

  function startListen() {
    listening = true
    shortcutCaptureActive.set(true)
  }

  function cancelListen() {
    listening = false
    shortcutCaptureActive.set(false)
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (!listening) return
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'Escape') {
      cancelListen()
      return
    }
    const captured = captureShortcutCode(e)
    if (!captured) return
    onchange(captured)
    cancelListen()
  }
</script>

<svelte:window onkeydown={onWindowKeydown} />

<div class="shortcut-key-field">
  <kbd class="shortcut-key" class:listening aria-label={ariaLabel}>{formatKeyCode(code)}</kbd>
  <button type="button" class="shortcut-change-btn" onclick={startListen} disabled={listening}>
    {listening ? 'Press a key…' : 'Change'}
  </button>
</div>

<style>
  .shortcut-key-field {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .shortcut-key {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 2rem;
    height: var(--control-height-input);
    padding: 0 8px;
    border-radius: var(--control-radius);
    border: 1px solid var(--border-frost);
    background: var(--surface-pane-muted);
    font-size: var(--type-md);
    font-weight: 600;
    font-family: inherit;
    color: var(--ink);
  }

  .shortcut-key.listening {
    border-color: var(--border-accent-medium);
    background: var(--surface-accent-soft);
    color: var(--accent);
  }

  .shortcut-change-btn {
    padding: 4px 8px;
    border: 1px solid var(--border-frost);
    border-radius: var(--control-radius);
    background: var(--surface-pane-muted);
    font-size: var(--type-sm);
    color: var(--ink);
    cursor: pointer;
  }

  .shortcut-change-btn:hover:not(:disabled) {
    background: var(--hover-accent);
  }

  .shortcut-change-btn:disabled {
    opacity: 0.75;
    cursor: default;
  }
</style>
